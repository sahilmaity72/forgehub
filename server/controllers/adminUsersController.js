import mongoose from "mongoose";
import User from "../models/User.js";
import Project from "../models/Project.js";
import Showcase from "../models/Showcase.js";
import Report from "../models/Report.js";
import { toAdminUser } from "../utils/adminMappers.js";
import {
  validateReasonBody,
  validateUserListQuery,
} from "../utils/adminValidators.js";
import { escapeRegExp } from "../utils/escapeRegExp.js";
import { totalPages } from "../utils/pagination.js";
import { moderationService } from "../services/moderationService.js";

const SORT_MAP = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  active: { lastActiveAt: -1, _id: -1 },
};

export const listAdminUsers = async (req, res, next) => {
  try {
    const { q, role, status, sort, page, limit, skip } = validateUserListQuery(req.query);
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (q) {
      // Anchored prefix match escaped with escapeRegExp to block ReDoS / injection.
      const prefix = new RegExp(`^${escapeRegExp(q)}`, "i");
      filter.$or = [{ name: prefix }, { email: prefix }];
    }

    const [total, docs] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select("name email avatar role status suspendedReason createdAt lastActiveAt")
        .sort(SORT_MAP[sort] || SORT_MAP.newest)
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    return res.status(200).json({
      items: docs.map(toAdminUser),
      page,
      limit,
      total,
      totalPages: totalPages(total, limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id)
      .select("name email avatar role status suspendedReason createdAt lastActiveAt")
      .lean();
    if (!user) return res.status(404).json({ message: "User not found" });

    const [projectsOwned, showcases, openReports] = await Promise.all([
      Project.countDocuments({ owner: id }),
      Showcase.countDocuments({ owner: id }),
      Report.countDocuments({ targetType: "user", targetId: id, status: "open" }),
    ]);

    return res.status(200).json({
      user: toAdminUser(user),
      summary: { projectsOwned, showcases, openReports },
    });
  } catch (error) {
    return next(error);
  }
};

export const suspendAdminUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const { updates, error } = validateReasonBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const updated = await moderationService.suspendUser({
      actor: req.user,
      targetId: id,
      reason: updates.reason,
      ip: req.ip,
    });
    return res.status(200).json({ user: toAdminUser(updated) });
  } catch (error) {
    return next(error);
  }
};

export const unsuspendAdminUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const updated = await moderationService.unsuspendUser({
      actor: req.user,
      targetId: id,
      ip: req.ip,
    });
    return res.status(200).json({ user: toAdminUser(updated) });
  } catch (error) {
    return next(error);
  }
};
