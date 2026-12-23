import mongoose from "mongoose";
import Report from "../models/Report.js";
import Showcase from "../models/Showcase.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import { toAdminProject, toAdminReport, toAdminShowcase } from "../utils/adminMappers.js";
import { validateContentListQuery, validateReasonBody, validateReportListQuery } from "../utils/adminValidators.js";
import { validateResolution } from "../utils/moderationRules.js";
import { escapeRegExp } from "../utils/escapeRegExp.js";
import { totalPages } from "../utils/pagination.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";
import { notifyAsync } from "../services/notificationService.js";
import { auditService } from "../services/auditService.js";
import { moderationService } from "../services/moderationService.js";

async function loadOpenReportCounts(targetType, ids) {
  if (!ids.length) return new Map();
  const rows = await Report.aggregate([
    { $match: { targetType, targetId: { $in: ids }, status: "open" } },
    { $group: { _id: "$targetId", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}

export const listAdminReports = async (req, res, next) => {
  try {
    const { status, targetType, reason, page, limit, skip } = validateReportListQuery(req.query);
    const filter = { status };
    if (targetType) filter.targetType = targetType;
    if (reason) filter.reason = reason;

    const [total, docs] = await Promise.all([
      Report.countDocuments(filter),
      Report.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .populate("reporter", "name").populate("resolvedBy", "name").lean(),
    ]);

    return res.status(200).json({
      items: docs.map(toAdminReport),
      page, limit, total, totalPages: totalPages(total, limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid report ID" });

    const report = await Report.findById(id)
      .populate("reporter", "name").populate("resolvedBy", "name").lean();
    if (!report) return res.status(404).json({ message: "Report not found" });

    let currentTarget = null;
    if (report.targetType === "showcase") {
      const sc = await Showcase.findById(report.targetId).select("title slug status featured hiddenReason likeCount").lean();
      if (sc) currentTarget = toAdminShowcase(sc);
    } else if (report.targetType === "project") {
      const p = await Project.findById(report.targetId).select("name category status members maxTeamSize createdAt").lean();
      if (p) currentTarget = toAdminProject(p);
    } else {
      const u = await User.findById(report.targetId).select("name email role status suspendedReason").lean();
      if (u) currentTarget = { _id: u._id, name: u.name, role: u.role, status: u.status, suspendedReason: u.suspendedReason || "" };
    }

    const otherOpenCount = await Report.countDocuments({
      _id: { $ne: report._id },
      targetType: report.targetType,
      targetId: report.targetId,
      status: "open",
    });

    return res.status(200).json({ report: toAdminReport(report), currentTarget, otherOpenCount });
  } catch (error) {
    return next(error);
  }
};

export const resolveAdminReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid report ID" });

    const existing = await Report.findById(id).lean();
    if (!existing) return res.status(404).json({ message: "Report not found" });

    const { updates, error } = validateResolution({
      targetType: existing.targetType,
      action: req.body?.action,
      note: req.body?.note,
      applyToAll: req.body?.applyToAll,
    });
    if (error) return res.status(400).json({ message: error });

    const resolvedAt = new Date();
    // Step 1: Atomically claim the report (open -> resolved) so two admins cannot both act on it.
    const claimed = await Report.findOneAndUpdate(
      { _id: id, status: "open" },
      {
        $set: {
          status: "resolved",
          resolution: updates.resolution,
          actionTaken: updates.actionTaken,
          resolutionNote: updates.note,
          resolvedBy: req.user._id,
          resolvedAt,
        },
      },
      { returnDocument: "after" }
    );
    if (!claimed) return res.status(409).json({ message: "Already resolved" });

    // Step 2: Run the moderation action; compensate (re-open) if the target disappeared or rule failed.
    const actionReason = updates.note || `Report reason: ${existing.reason}`;
    try {
      if (updates.actionTaken === "hide-showcase") {
        await moderationService.hideShowcase({ actor: req.user, showcaseId: existing.targetId, reason: actionReason, ip: req.ip });
      } else if (updates.actionTaken === "suspend-user") {
        await moderationService.suspendUser({ actor: req.user, targetId: existing.targetId, reason: actionReason, ip: req.ip });
      } else if (updates.actionTaken === "delete-project") {
        await moderationService.deleteProjectAsAdmin({ actor: req.user, projectId: existing.targetId, reason: actionReason, ip: req.ip });
      }
    } catch (actionErr) {
      await Report.findByIdAndUpdate(id, {
        $set: { status: "open", resolution: null, actionTaken: null, resolutionNote: "", resolvedBy: null, resolvedAt: null },
      });
      return res.status(409).json({ message: actionErr?.message || "Could not complete moderation action" });
    }

    // Step 3: Resolve sibling open reports for the same target when requested.
    const resolvedReports = [{ _id: claimed._id, reporter: claimed.reporter }];
    if (updates.applyToAll) {
      const others = await Report.find({
        _id: { $ne: claimed._id },
        targetType: claimed.targetType,
        targetId: claimed.targetId,
        status: "open",
      }).select("_id reporter").lean();

      if (others.length > 0) {
        await Report.updateMany(
          { _id: { $in: others.map((o) => o._id) }, status: "open" },
          {
            $set: {
              status: "resolved",
              resolution: updates.resolution,
              actionTaken: updates.actionTaken,
              resolutionNote: updates.note,
              resolvedBy: req.user._id,
              resolvedAt,
            },
          }
        );
        resolvedReports.push(...others);
      }
    }

    // Step 4: Audit the resolution and notify each reporter generically (deduped per report).
    await auditService.record({
      actorId: req.user._id,
      action: "report.resolve",
      targetType: "report",
      targetId: claimed._id,
      summary: `Resolved ${claimed.targetType} report (${updates.actionTaken})`,
      meta: { count: resolvedReports.length, resolution: updates.resolution },
      ip: req.ip,
    });

    for (const r of resolvedReports) {
      notifyAsync({
        recipients: [r.reporter],
        type: "report:resolved",
        dedupeKey: dedupeKeys.reportResolved(r._id),
        ctx: {},
      });
    }

    return res.status(200).json({ report: toAdminReport(claimed), resolvedCount: resolvedReports.length });
  } catch (error) {
    return next(error);
  }
};

export const listAdminShowcases = async (req, res, next) => {
  try {
    const { q, status, featured, page, limit, skip } = validateContentListQuery(req.query, "showcase");
    const filter = {};
    if (status) filter.status = status;
    if (featured) filter.featured = true;
    if (q) filter.title = new RegExp(`^${escapeRegExp(q)}`, "i");

    const [total, docs, featuredCount] = await Promise.all([
      Showcase.countDocuments(filter),
      Showcase.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .populate("owner", "name").lean(),
      Showcase.countDocuments({ featured: true }),
    ]);
    const counts = await loadOpenReportCounts("showcase", docs.map((d) => d._id));

    return res.status(200).json({
      items: docs.map((d) => toAdminShowcase(d, { openReports: counts.get(String(d._id)) || 0 })),
      featuredCount,
      page, limit, total, totalPages: totalPages(total, limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const hideAdminShowcase = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid showcase ID" });
    const { updates, error } = validateReasonBody(req.body);
    if (error) return res.status(400).json({ message: error });
    const sc = await moderationService.hideShowcase({ actor: req.user, showcaseId: req.params.id, reason: updates.reason, ip: req.ip });
    return res.status(200).json({ showcase: toAdminShowcase(sc) });
  } catch (error) { return next(error); }
};

export const restoreAdminShowcase = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid showcase ID" });
    const sc = await moderationService.restoreShowcase({ actor: req.user, showcaseId: req.params.id, ip: req.ip });
    return res.status(200).json({ showcase: toAdminShowcase(sc) });
  } catch (error) { return next(error); }
};

export const featureAdminShowcase = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid showcase ID" });
    const sc = await moderationService.featureShowcase({ actor: req.user, showcaseId: req.params.id, ip: req.ip });
    return res.status(200).json({ showcase: toAdminShowcase(sc) });
  } catch (error) { return next(error); }
};

export const unfeatureAdminShowcase = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid showcase ID" });
    const sc = await moderationService.unfeatureShowcase({ actor: req.user, showcaseId: req.params.id, ip: req.ip });
    return res.status(200).json({ showcase: toAdminShowcase(sc) });
  } catch (error) { return next(error); }
};

export const listAdminProjects = async (req, res, next) => {
  try {
    const { q, status, page, limit, skip } = validateContentListQuery(req.query, "project");
    const filter = {};
    if (status) filter.status = status;
    if (q) filter.name = new RegExp(`^${escapeRegExp(q)}`, "i");

    const [total, docs] = await Promise.all([
      Project.countDocuments(filter),
      Project.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .select("name category status owner members maxTeamSize createdAt")
        .populate("owner", "name").lean(),
    ]);
    const counts = await loadOpenReportCounts("project", docs.map((d) => d._id));

    return res.status(200).json({
      items: docs.map((d) => toAdminProject(d, { openReports: counts.get(String(d._id)) || 0 })),
      page, limit, total, totalPages: totalPages(total, limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAdminProject = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
    const { updates, error } = validateReasonBody(req.body);
    if (error) return res.status(400).json({ message: error });
    await moderationService.deleteProjectAsAdmin({ actor: req.user, projectId: req.params.id, reason: updates.reason, ip: req.ip });
    return res.status(200).json({ message: "Project deleted" });
  } catch (error) { return next(error); }
};
