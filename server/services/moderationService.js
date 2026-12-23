import UserModel from "../models/User.js";
import ShowcaseModel from "../models/Showcase.js";
import ProjectModel from "../models/Project.js";
import { MAX_FEATURED } from "../utils/constants.js";
import { canSuspend } from "../utils/moderationRules.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";
import { notifyAsync } from "./notificationService.js";
import { auditService } from "./auditService.js";
import { disconnectUser } from "./realtime.js";
import { deleteProjectCascade as defaultCascade } from "./projectCascade.js";

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function createModerationService({
  User = UserModel,
  Showcase = ShowcaseModel,
  Project = ProjectModel,
  notify = { notifyAsync },
  audit = auditService,
  realtime = { disconnectUser },
  deleteProjectCascade = defaultCascade,
  now = Date.now,
} = {}) {
  async function suspendUser({ actor, targetId, reason, ip = "" }) {
    const target = await User.findById(targetId);
    if (!target) throw httpError(404, "User not found");

    const check = canSuspend(actor, target);
    if (!check.ok) throw httpError(409, check.reason);

    // Conditional update prevents suspending an admin or double-suspending concurrently.
    const updated = await User.findOneAndUpdate(
      { _id: target._id, role: "user", status: "active" },
      {
        $set: {
          status: "suspended",
          suspendedReason: reason,
          suspendedAt: new Date(now()),
          suspendedBy: actor._id,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) throw httpError(409, "User cannot be suspended");

    try {
      await realtime.disconnectUser?.(updated._id, reason);
    } catch {
      // Disconnecting sockets is best-effort; REST `protect` still blocks immediately.
    }

    await audit.record({
      actorId: actor._id,
      action: "user.suspend",
      targetType: "user",
      targetId: updated._id,
      summary: `Suspended user ${updated.name || updated._id}`,
      meta: { reason },
      ip,
    });
    return updated;
  }

  async function unsuspendUser({ actor, targetId, ip = "" }) {
    const updated = await User.findOneAndUpdate(
      { _id: targetId, status: "suspended" },
      {
        $set: {
          status: "active",
          suspendedReason: "",
          suspendedAt: null,
          suspendedBy: null,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) {
      const exists = await User.findById(targetId);
      throw exists
        ? httpError(409, "User is not suspended")
        : httpError(404, "User not found");
    }

    await audit.record({
      actorId: actor._id,
      action: "user.unsuspend",
      targetType: "user",
      targetId: updated._id,
      summary: `Unsuspended user ${updated.name || updated._id}`,
      meta: {},
      ip,
    });
    return updated;
  }

  async function hideShowcase({ actor, showcaseId, reason, ip = "" }) {
    const hideDate = new Date(now());
    // Aggregation pipeline update atomically copies the current `status` field into
    // `statusBeforeHide` in the SAME write, avoiding a read-then-write race.
    const updated = await Showcase.findOneAndUpdate(
      { _id: showcaseId, status: { $in: ["draft", "published"] } },
      [
        {
          $set: {
            statusBeforeHide: "$status",
            status: "hidden",
            hiddenReason: reason,
            hiddenBy: actor._id,
            hiddenAt: hideDate,
            featured: false,
          },
        },
      ],
      { returnDocument: "after" }
    );
    if (!updated) {
      const exists = await Showcase.findById(showcaseId);
      throw exists
        ? httpError(409, "Showcase is already hidden")
        : httpError(404, "Showcase not found");
    }

    notify.notifyAsync({
      recipients: [updated.owner],
      type: "showcase:hidden",
      projectId: updated.project,
      dedupeKey: dedupeKeys.showcaseHidden(updated._id, hideDate.toISOString()),
      ctx: {
        projectId: String(updated.project),
        showcaseTitle: updated.title,
        reason,
      },
    });

    await audit.record({
      actorId: actor._id,
      action: "showcase.hide",
      targetType: "showcase",
      targetId: updated._id,
      summary: `Hid showcase ${updated.title || updated.slug}`,
      meta: { reason, slug: updated.slug },
      ip,
    });
    return updated;
  }

  async function restoreShowcase({ actor, showcaseId, ip = "" }) {
    const restoreDate = new Date(now());
    const updated = await Showcase.findOneAndUpdate(
      { _id: showcaseId, status: "hidden" },
      [
        {
          $set: {
            status: { $ifNull: ["$statusBeforeHide", "draft"] },
            statusBeforeHide: null,
            hiddenReason: "",
            hiddenBy: null,
            hiddenAt: null,
          },
        },
      ],
      { returnDocument: "after" }
    );
    if (!updated) {
      const exists = await Showcase.findById(showcaseId);
      throw exists
        ? httpError(409, "Showcase is not hidden")
        : httpError(404, "Showcase not found");
    }

    notify.notifyAsync({
      recipients: [updated.owner],
      type: "showcase:restored",
      projectId: updated.project,
      dedupeKey: dedupeKeys.showcaseRestored(updated._id, restoreDate.toISOString()),
      ctx: {
        projectId: String(updated.project),
        showcaseTitle: updated.title,
      },
    });

    await audit.record({
      actorId: actor._id,
      action: "showcase.restore",
      targetType: "showcase",
      targetId: updated._id,
      summary: `Restored showcase ${updated.title || updated.slug}`,
      meta: { slug: updated.slug },
      ip,
    });
    return updated;
  }

  async function featureShowcase({ actor, showcaseId, ip = "" }) {
    const existing = await Showcase.findById(showcaseId);
    if (!existing) throw httpError(404, "Showcase not found");
    if (existing.status !== "published") {
      throw httpError(409, "Only published showcases can be featured");
    }
    if (existing.featured) throw httpError(409, "Showcase is already featured");

    // Small concurrent race above MAX_FEATURED is harmless for a curated home shelf.
    const count = await Showcase.countDocuments({ featured: true });
    if (count >= MAX_FEATURED) {
      throw httpError(409, `You can feature at most ${MAX_FEATURED} showcases`);
    }

    const updated = await Showcase.findOneAndUpdate(
      { _id: showcaseId, status: "published", featured: false },
      { $set: { featured: true } },
      { returnDocument: "after" }
    );
    if (!updated) throw httpError(409, "Showcase could not be featured");

    await audit.record({
      actorId: actor._id,
      action: "showcase.feature",
      targetType: "showcase",
      targetId: updated._id,
      summary: `Featured showcase ${updated.title || updated.slug}`,
      meta: { slug: updated.slug },
      ip,
    });
    return updated;
  }

  async function unfeatureShowcase({ actor, showcaseId, ip = "" }) {
    const updated = await Showcase.findOneAndUpdate(
      { _id: showcaseId, featured: true },
      { $set: { featured: false } },
      { returnDocument: "after" }
    );
    if (!updated) {
      const exists = await Showcase.findById(showcaseId);
      throw exists
        ? httpError(409, "Showcase is not featured")
        : httpError(404, "Showcase not found");
    }

    await audit.record({
      actorId: actor._id,
      action: "showcase.unfeature",
      targetType: "showcase",
      targetId: updated._id,
      summary: `Unfeatured showcase ${updated.title || updated.slug}`,
      meta: { slug: updated.slug },
      ip,
    });
    return updated;
  }

  async function deleteProjectAsAdmin({ actor, projectId, reason, ip = "" }) {
    const existing = await Project.findById(projectId);
    if (!existing) throw httpError(404, "Project not found");

    const projectName = existing.name || String(existing._id);
    const ownerId = existing.owner;
    const deleted = await Project.findOneAndDelete({ _id: projectId });
    if (!deleted) throw httpError(404, "Project not found");

    await deleteProjectCascade(deleted);

    await audit.record({
      actorId: actor._id,
      action: "project.delete",
      targetType: "project",
      targetId: deleted._id,
      summary: `Deleted project ${projectName}`,
      meta: { reason, ownerId: ownerId ? String(ownerId) : null },
      ip,
    });
    return deleted;
  }

  return {
    suspendUser,
    unsuspendUser,
    hideShowcase,
    restoreShowcase,
    featureShowcase,
    unfeatureShowcase,
    deleteProjectAsAdmin,
  };
}

export const moderationService = createModerationService();
