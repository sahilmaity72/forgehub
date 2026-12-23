import Report from "../models/Report.js";
import Showcase from "../models/Showcase.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import { validateReportInput } from "../utils/reportValidators.js";

function truncateLabel(value) {
  return String(value || "").trim().slice(0, 120);
}

export const createReport = async (req, res, next) => {
  try {
    const { updates, error } = validateReportInput(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    const { targetType, targetId, reason, details } = updates;
    const reporterId = req.user._id;
    let resolvedId = null;
    let snapshot = null;

    if (targetType === "showcase") {
      // Only published showcases are reportable publicly (unpublished returns 404).
      const sc = await Showcase.findOne({ slug: targetId, status: "published" })
        .select("_id title owner slug")
        .lean();
      if (!sc) return res.status(404).json({ message: "Showcase not found" });
      if (String(sc.owner) === String(reporterId)) {
        return res.status(409).json({ message: "You cannot report your own showcase" });
      }
      resolvedId = sc._id;
      snapshot = { label: truncateLabel(sc.title || sc.slug), ownerId: sc.owner, slug: sc.slug };
    } else if (targetType === "project") {
      const proj = await Project.findById(targetId).select("_id name owner").lean();
      if (!proj) return res.status(404).json({ message: "Project not found" });
      if (String(proj.owner) === String(reporterId)) {
        return res.status(409).json({ message: "You cannot report your own project" });
      }
      resolvedId = proj._id;
      snapshot = { label: truncateLabel(proj.name), ownerId: proj.owner, slug: "" };
    } else {
      const targetUser = await User.findById(targetId).select("_id name").lean();
      if (!targetUser) return res.status(404).json({ message: "User not found" });
      if (String(targetUser._id) === String(reporterId)) {
        return res.status(409).json({ message: "You cannot report yourself" });
      }
      resolvedId = targetUser._id;
      snapshot = { label: truncateLabel(targetUser.name), ownerId: targetUser._id, slug: "" };
    }

    await Report.create({
      reporter: reporterId,
      targetType,
      targetId: resolvedId,
      snapshot,
      reason,
      details,
    });

    // Never echo the stored report or reveal moderation status to the reporter.
    return res.status(201).json({ message: "Thanks. We'll review it." });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: "You have already reported this" });
    }
    return next(err);
  }
};
