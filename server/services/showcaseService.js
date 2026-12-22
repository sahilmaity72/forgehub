import Showcase from "../models/Showcase.js";
import Like from "../models/Like.js";
import Bookmark from "../models/Bookmark.js";
import cloudinary from "../config/cloudinary.js";
import { makeSlug } from "../utils/slug.js";

export async function getOrCreateDraft(project, ownerId) {
  const existing = await Showcase.findOne({ project: project._id });
  if (existing) return existing;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const slug = makeSlug(project.name);
      return await Showcase.findOneAndUpdate(
        { project: project._id },
        {
          $setOnInsert: {
            project: project._id,
            owner: ownerId,
            slug,
            title: project.name,
            category: project.category || "other",
            techStack: Array.isArray(project.technologies)
              ? project.technologies.slice(0, 15)
              : [],
            liveLink: project.liveLink || "",
            status: "draft",
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    } catch (err) {
      if (err?.code === 11000) {
        const found = await Showcase.findOne({ project: project._id });
        if (found) return found;
        continue;
      }
      throw err;
    }
  }
  throw new Error("Could not generate a unique showcase slug");
}

/**
 * Atomically append a screenshot ONLY when fewer than 6 exist.
 * Filter `"screenshots.5": { $exists: false }` checks index 5 (the 6th item).
 * A read-then-write check would let two simultaneous uploads both pass at count 5
 * and store 7 screenshots; MongoDB executes this conditional update atomically.
 */
export async function addScreenshot(showcaseId, shot) {
  return Showcase.findOneAndUpdate(
    { _id: showcaseId, "screenshots.5": { $exists: false } },
    { $push: { screenshots: shot } },
    { returnDocument: "after" }
  );
}

export async function removeScreenshot(showcaseId, shotId) {
  const showcase = await Showcase.findById(showcaseId);
  if (!showcase) return { showcase: null, removed: null };

  const target = showcase.screenshots.id(shotId);
  if (!target) return { showcase, removed: null };

  const removed = target.toObject();
  const updated = await Showcase.findByIdAndUpdate(
    showcaseId,
    { $pull: { screenshots: { _id: shotId } } },
    { returnDocument: "after" }
  );
  return { showcase: updated, removed };
}

export async function reorderScreenshots(showcaseId, orderIds) {
  const showcase = await Showcase.findById(showcaseId);
  if (!showcase) return null;

  const byId = new Map(showcase.screenshots.map((s) => [String(s._id), s]));
  showcase.screenshots = orderIds.map((id) => byId.get(String(id))).filter(Boolean);
  await showcase.save();
  return showcase;
}

export async function publishShowcase(showcaseId, category) {
  return Showcase.findOneAndUpdate(
    { _id: showcaseId, status: "draft" },
    { $set: { status: "published", publishedAt: new Date(), category } },
    { returnDocument: "after" }
  );
}

export async function unpublishShowcase(showcaseId) {
  return Showcase.findOneAndUpdate(
    { _id: showcaseId, status: "published" },
    { $set: { status: "draft" } },
    { returnDocument: "after" }
  );
}

export async function destroyCloudinaryAssets(screenshots = []) {
  for (const shot of screenshots) {
    if (!shot?.publicId) continue;
    try {
      await cloudinary.uploader.destroy(shot.publicId, { invalidate: true });
    } catch (err) {
      // Best-effort cleanup: log message only, never fail the caller.
      console.error("Cloudinary cleanup error:", err?.message || "error");
    }
  }
}

export async function deleteShowcaseAndChildren(projectId) {
  const showcase = await Showcase.findOneAndDelete({ project: projectId });
  if (!showcase) return null;

  await Promise.all([
    Like.deleteMany({ showcase: showcase._id }),
    Bookmark.deleteMany({ showcase: showcase._id }),
  ]);

  await destroyCloudinaryAssets(showcase.screenshots);
  return showcase;
}
