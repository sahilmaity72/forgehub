import mongoose from "mongoose";
import Task from "../models/Task.js";
import { changeRole, releaseSlot } from "../services/teamService.js";
import { emitToProject, forceLeaveProject } from "../services/realtime.js";
import { EVENTS } from "../sockets/events.js";
import { notifyAsync } from "../services/notificationService.js";
import { dedupeKeys, toHourBucket } from "../utils/dedupeKeys.js";
import { validateRoleUpdate } from "../utils/requestValidators.js";

export const getTeam = async (req, res, next) => {
  try {
    await req.project.populate("members", "name avatar");
    const roleMap = new Map(
      (req.project.memberRoles || []).map((entry) => [
        String(entry.user),
        entry,
      ])
    );

    const members = (req.project.members || []).map((member) => {
      const entry = roleMap.get(String(member._id));
      return {
        _id: member._id,
        name: member.name,
        avatar: member.avatar || "",
        role: entry?.role || "other",
        joinedAt: entry?.joinedAt || req.project.createdAt,
        isOwner: req.project.owner.equals(member._id),
      };
    });

    return res.status(200).json({ members });
  } catch (error) {
    return next(error);
  }
};

export const updateMemberRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const isOwner = req.project.owner.equals(req.user._id);
    const isSelf = String(req.user._id) === String(userId);
    if (!isOwner && !isSelf) {
      return res
        .status(403)
        .json({ message: "You can only change your own role" });
    }

    const isInTeam = req.project.members.some((m) => String(m) === String(userId));
    if (!isInTeam) {
      return res.status(404).json({ message: "Member not found on this team" });
    }

    const { updates, error } = validateRoleUpdate(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    const updated = await changeRole(req.project._id, userId, updates.role);
    if (!updated) {
      return res.status(404).json({ message: "Member role entry not found" });
    }

    emitToProject(req.project._id, EVENTS.TEAM_CHANGED, {
      projectId: String(req.project._id),
    });

    return res.status(200).json({ userId, role: updates.role });
  } catch (error) {
    return next(error);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const isOwner = req.project.owner.equals(req.user._id);
    const isSelf = String(req.user._id) === String(userId);

    if (isOwner && isSelf) {
      return res.status(400).json({
        message: "Owners cannot leave; delete the project instead",
      });
    }

    if (!isOwner && !isSelf) {
      return res
        .status(403)
        .json({ message: "Only the project owner can remove other members" });
    }

    const isInTeam = req.project.members.some((m) => String(m) === String(userId));
    if (!isInTeam) {
      return res.status(404).json({ message: "Member not found on this team" });
    }

    // Note: Public showcase member lists are read live from Project.members,
    // so removing a member here automatically removes them from the public showcase.
    const updated = await releaseSlot(req.project._id, userId);
    if (!updated) {
      return res.status(404).json({ message: "Project not found" });
    }
    // Unassign the removed/departing member's tasks in this project only.
    await Task.updateMany(
      { project: req.project._id, assignee: userId },
      { $set: { assignee: null } }
    );

    // Kick their open sockets out of the chat room, then tell remaining members.
    // Best-effort: DB removal already succeeded, so socket cleanup must never trigger a 500.
    await Promise.resolve(forceLeaveProject(req.project._id, userId)).catch(() => {});
    emitToProject(req.project._id, EVENTS.TEAM_CHANGED, {
      projectId: String(req.project._id),
    });

    if (!isSelf) {
      notifyAsync({
        recipients: [userId],
        type: "team:removed",
        actorId: req.user._id,
        projectId: req.project._id,
        dedupeKey: dedupeKeys.removed(req.project._id, userId, toHourBucket()),
        ctx: {
          projectId: String(req.project._id),
          projectName: req.project.name,
        },
      });
    }

    return res.status(200).json({
      message: isSelf ? "Left the team" : "Member removed",
      memberCount: updated.members?.length ?? 0,
    });
  } catch (error) {
    return next(error);
  }
};
