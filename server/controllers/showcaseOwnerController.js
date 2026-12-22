import crypto from "node:crypto";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import Showcase from "../models/Showcase.js";
import {
  addScreenshot,
  deleteShowcaseAndChildren,
  destroyCloudinaryAssets,
  getOrCreateDraft,
  publishShowcase,
  removeScreenshot,
  reorderScreenshots,
  unpublishShowcase,
} from "../services/showcaseService.js";
import { setShowcaseVisibility } from "../services/teamService.js";
import {
  validateReorder,
  validateScreenshotMeta,
  validateShowcaseDraft,
} from "../utils/showcaseValidators.js";
import { publishChecklist, toOwnerView } from "../utils/showcaseMappers.js";

function uploadScreenshotBuffer(buffer, projectId) {
  const publicId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `forgehub/showcase/${projectId}`,
        public_id: publicId,
        overwrite: false,
        transformation: [
          { width: 1600, crop: "limit" },
          { quality: "auto", fetch_format: "auto" },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export const getOwnerShowcase = async (req, res, next) => {
  try {
    const showcase = await Showcase.findOne({ project: req.project._id }).lean();
    return res.status(200).json(toOwnerView(showcase, req.project));
  } catch (error) {
    return next(error);
  }
};

export const saveOwnerShowcase = async (req, res, next) => {
  try {
    const existing = await Showcase.findOne({ project: req.project._id });
    if (existing?.status === "hidden") {
      return res.status(409).json({ message: "Hidden showcases cannot be edited" });
    }

    const { updates, error } = validateShowcaseDraft(req.body ?? {}, {
      isPartial: Boolean(existing),
    });
    if (error) return res.status(400).json({ message: error });

    const draft = existing || (await getOrCreateDraft(req.project, req.user._id));
    Object.assign(draft, updates);
    await draft.save();

    return res.status(200).json(toOwnerView(draft, req.project));
  } catch (error) {
    return next(error);
  }
};

export const uploadShowcaseScreenshot = async (req, res, next) => {
  const fileBuffer = req.file?.buffer;
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  let uploaded = null;
  try {
    const draft = await getOrCreateDraft(req.project, req.user._id);
    if (draft.status === "hidden") {
      return res.status(409).json({ message: "Hidden showcases cannot be modified" });
    }

    try {
      uploaded = await uploadScreenshotBuffer(fileBuffer, req.project._id);
    } catch (cloudErr) {
      console.error("Cloudinary screenshot error:", cloudErr.message);
      return res.status(502).json({ message: "Image upload failed" });
    }

    const updated = await addScreenshot(draft._id, {
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      width: uploaded.width || null,
      height: uploaded.height || null,
      alt: "",
      caption: "",
    });

    if (!updated) {
      await destroyCloudinaryAssets([{ publicId: uploaded.public_id }]);
      return res.status(409).json({ message: "A showcase can have at most 6 screenshots" });
    }

    return res.status(201).json(toOwnerView(updated, req.project));
  } catch (error) {
    if (uploaded?.public_id) {
      await destroyCloudinaryAssets([{ publicId: uploaded.public_id }]);
    }
    return next(error);
  } finally {
    if (req.file) req.file.buffer = null;
  }
};

export const updateShowcaseScreenshot = async (req, res, next) => {
  try {
    const { shotId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(shotId)) {
      return res.status(400).json({ message: "Invalid screenshot ID" });
    }

    const { updates, error } = validateScreenshotMeta(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    const showcase = await Showcase.findOne({ project: req.project._id });
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    const shot = showcase.screenshots.id(shotId);
    if (!shot) return res.status(404).json({ message: "Screenshot not found" });

    if (updates.alt !== undefined) shot.alt = updates.alt;
    if (updates.caption !== undefined) shot.caption = updates.caption;
    await showcase.save();

    return res.status(200).json(toOwnerView(showcase, req.project));
  } catch (error) {
    return next(error);
  }
};

export const deleteShowcaseScreenshot = async (req, res, next) => {
  try {
    const { shotId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(shotId)) {
      return res.status(400).json({ message: "Invalid screenshot ID" });
    }

    const showcase = await Showcase.findOne({ project: req.project._id });
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    const { showcase: updated, removed } = await removeScreenshot(showcase._id, shotId);
    if (!removed) return res.status(404).json({ message: "Screenshot not found" });

    await destroyCloudinaryAssets([removed]);
    return res.status(200).json(toOwnerView(updated, req.project));
  } catch (error) {
    return next(error);
  }
};

export const reorderShowcaseScreenshots = async (req, res, next) => {
  try {
    const showcase = await Showcase.findOne({ project: req.project._id });
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    const currentIds = showcase.screenshots.map((s) => s._id);
    const { updates, error } = validateReorder(req.body ?? {}, currentIds);
    if (error) return res.status(400).json({ message: error });

    const updated = await reorderScreenshots(showcase._id, updates.order);
    return res.status(200).json(toOwnerView(updated, req.project));
  } catch (error) {
    return next(error);
  }
};

export const publishOwnerShowcase = async (req, res, next) => {
  try {
    const showcase = await Showcase.findOne({ project: req.project._id });
    if (!showcase) return res.status(404).json({ message: "Create a draft first" });
    if (showcase.status === "hidden") {
      return res.status(409).json({ message: "Hidden showcases cannot be published" });
    }

    const checklist = publishChecklist(showcase, req.project);
    if (!checklist.ready) {
      return res.status(409).json({
        message: "Showcase is not ready to publish",
        missing: checklist.missing,
      });
    }

    const published = await publishShowcase(showcase._id, req.project.category);
    if (!published) {
      return res.status(409).json({ message: "Showcase is already published or hidden" });
    }

    return res.status(200).json(toOwnerView(published, req.project));
  } catch (error) {
    return next(error);
  }
};

export const unpublishOwnerShowcase = async (req, res, next) => {
  try {
    const showcase = await Showcase.findOne({ project: req.project._id });
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });
    if (showcase.status === "hidden") {
      return res.status(409).json({ message: "Hidden showcases cannot be unpublished" });
    }

    const updated = await unpublishShowcase(showcase._id);
    if (!updated) {
      return res.status(409).json({ message: "Showcase is not currently published" });
    }
    return res.status(200).json(toOwnerView(updated, req.project));
  } catch (error) {
    return next(error);
  }
};

export const deleteOwnerShowcase = async (req, res, next) => {
  try {
    await deleteShowcaseAndChildren(req.project._id);
    return res.status(200).json({ message: "Showcase deleted" });
  } catch (error) {
    return next(error);
  }
};

export const updateMyShowcaseVisibility = async (req, res, next) => {
  try {
    const hidden = req.body?.hidden;
    if (typeof hidden !== "boolean") {
      return res.status(400).json({ message: "hidden must be a boolean" });
    }
    const updated = await setShowcaseVisibility(req.project._id, req.user._id, hidden);
    if (!updated) {
      return res.status(404).json({ message: "Member entry not found" });
    }
    return res.status(200).json({ hidden });
  } catch (error) {
    return next(error);
  }
};
