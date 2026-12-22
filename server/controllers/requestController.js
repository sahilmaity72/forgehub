import mongoose from "mongoose";
import Project from "../models/Project.js";
import CollaborationRequest from "../models/CollaborationRequest.js";
import { calculateCompatibility } from "../services/matchingService.js";
import { claimSlot } from "../services/teamService.js";
import { emitToProject } from "../services/realtime.js";
import { EVENTS } from "../sockets/events.js";
import { notifyAsync } from "../services/notificationService.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";
import { parsePagination } from "../utils/pagination.js";
import {
  parseRequestStatusFilter,
  validateCreateRequest,
  validateDecisionRole,
  validateRejectNote,
} from "../utils/requestValidators.js";

const PUBLIC_APPLICANT_FIELDS =
  "name avatar bio skills interests experienceLevel availability githubUsername";
const MAX_REQUESTS_PER_PROJECT = 3;

async function restoreRequestPending(requestId) {
  try {
    await CollaborationRequest.findByIdAndUpdate(requestId, {
      $set: { status: "pending" },
      $unset: { decidedAt: 1 },
    });
  } catch (restoreError) {
    console.error("Failed to restore pending request:", restoreError.message);
  }
}

export const createRequest = async (req, res, next) => {
  try {
    const project = req.project;
    if (project.status !== "recruiting") {
      return res.status(409).json({ message: "Project is not recruiting" });
    }
    const isOwner = project.owner.equals(req.user._id);
    const isMember = project.members.some((m) => m.equals(req.user._id));
    if (isOwner || isMember) {
      return res.status(409).json({ message: "You are already on this team" });
    }
    if (project.members.length >= project.maxTeamSize) {
      return res.status(409).json({ message: "Team is full" });
    }

    const { updates, error } = validateCreateRequest(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    const existingPending = await CollaborationRequest.exists({
      project: project._id,
      applicant: req.user._id,
      status: "pending",
    });
    if (existingPending) {
      return res
        .status(409)
        .json({ message: "You already have a pending request for this project" });
    }

    const totalForProject = await CollaborationRequest.countDocuments({
      project: project._id,
      applicant: req.user._id,
    });
    if (totalForProject >= MAX_REQUESTS_PER_PROJECT) {
      return res.status(409).json({ message: "Too many requests for this project" });
    }

    const request = await CollaborationRequest.create({
      project: project._id,
      applicant: req.user._id,
      ...updates,
    });

    notifyAsync({
      recipients: [project.owner],
      type: "request:new",
      actorId: req.user._id,
      projectId: project._id,
      dedupeKey: dedupeKeys.requestNew(request._id),
      ctx: {
        actorName: req.user.name,
        projectId: String(project._id),
        projectName: project.name,
      },
    });
    return res.status(201).json(request);
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "You already have a pending request for this project" });
    }
    return next(error);
  }
};

export const withdrawRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }
    const existing = await CollaborationRequest.findById(id);
    if (!existing) return res.status(404).json({ message: "Request not found" });
    if (!existing.applicant.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the applicant can withdraw this request" });
    }

    const updated = await CollaborationRequest.findOneAndUpdate(
      { _id: id, applicant: req.user._id, status: "pending" },
      { $set: { status: "withdrawn", decidedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!updated) {
      return res.status(409).json({ message: "Only pending requests can be withdrawn" });
    }
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const acceptRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }
    const existing = await CollaborationRequest.findById(id);
    if (!existing) return res.status(404).json({ message: "Request not found" });

    const project = await Project.findById(existing.project);
    if (!project) return res.status(404).json({ message: "Project not found" });
    if (!project.owner.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the project owner can accept requests" });
    }

    const { updates, error } = validateDecisionRole(req.body ?? {}, existing.preferredRole);
    if (error) return res.status(400).json({ message: error });

    // Step 1: Atomically claim the request transition (pending -> accepted) first
    // so two concurrent accept calls cannot both add the same applicant.
    const accepted = await CollaborationRequest.findOneAndUpdate(
      { _id: id, status: "pending" },
      { $set: { status: "accepted", decidedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!accepted) {
      return res.status(409).json({ message: "Request is no longer pending" });
    }

    // Step 2: Atomically claim a team slot. If full/closed/already a member OR if
    // anything throws after Step 1, compensate by restoring status back to pending.
    try {
      const updatedProject = await claimSlot(project._id, existing.applicant, updates.role);
      if (!updatedProject) {
        await restoreRequestPending(id);
        return res.status(409).json({
          message: "Team is full, not recruiting, or applicant is already a member",
        });
      }

      emitToProject(project._id, EVENTS.TEAM_CHANGED, {
        projectId: String(project._id),
      });

      const otherMembers = (updatedProject.members || []).filter(
        (m) => String(m) !== String(existing.applicant)
      );
      notifyAsync({
        recipients: [existing.applicant],
        type: "request:accepted",
        actorId: req.user._id,
        projectId: project._id,
        dedupeKey: dedupeKeys.requestDecision(accepted._id),
        ctx: {
          projectId: String(project._id),
          projectName: project.name,
        },
      });
      if (otherMembers.length > 0) {
        const applicantUser = await mongoose.model("User").findById(existing.applicant).select("name").lean();
        notifyAsync({
          recipients: otherMembers,
          type: "team:member-joined",
          actorId: req.user._id,
          projectId: project._id,
          dedupeKey: dedupeKeys.memberJoined(project._id, existing.applicant),
          ctx: {
            actorName: applicantUser?.name || "A developer",
            projectId: String(project._id),
            projectName: project.name,
          },
        });
      }
      return res.status(200).json({
        request: accepted,
        memberCount: updatedProject.members.length,
      });
    } catch (err) {
      await restoreRequestPending(id);
      return next(err);
    }
  } catch (error) {
    return next(error);
  }
};

export const rejectRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }
    const existing = await CollaborationRequest.findById(id);
    if (!existing) return res.status(404).json({ message: "Request not found" });

    const project = await Project.findById(existing.project);
    if (!project) return res.status(404).json({ message: "Project not found" });
    if (!project.owner.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the project owner can reject requests" });
    }

    const { updates, error } = validateRejectNote(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    const rejected = await CollaborationRequest.findOneAndUpdate(
      { _id: id, status: "pending" },
      { $set: { status: "rejected", decidedAt: new Date(), decisionNote: updates.note } },
      { returnDocument: "after" }
    );
    if (!rejected) {
      return res.status(409).json({ message: "Request is no longer pending" });
    }

    notifyAsync({
      recipients: [existing.applicant],
      type: "request:rejected",
      actorId: req.user._id,
      projectId: project._id,
      dedupeKey: dedupeKeys.requestDecision(rejected._id),
      ctx: {
        projectId: String(project._id),
        projectName: project.name,
        note: updates.note,
      },
    });
    return res.status(200).json(rejected);
  } catch (error) {
    return next(error);
  }
};

export const listProjectRequests = async (req, res, next) => {
  try {
    const filter = { project: req.project._id };
    const status = parseRequestStatusFilter(req.query.status);
    if (status) filter.status = status;

    const { page, limit, skip } = parsePagination(req.query);
    const total = await CollaborationRequest.countDocuments(filter);

    const docs = await CollaborationRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("applicant", PUBLIC_APPLICANT_FIELDS)
      .lean();

    const requests = docs.map((doc) => ({
      ...doc,
      compatibility: doc.applicant
        ? calculateCompatibility(doc.applicant, req.project)
        : null,
    }));

    return res.status(200).json({
      requests,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const listMyRequests = async (req, res, next) => {
  try {
    const filter = { applicant: req.user._id };
    const status = parseRequestStatusFilter(req.query.status);
    if (status) filter.status = status;

    const { page, limit, skip } = parsePagination(req.query);
    const [total, requests] = await Promise.all([
      CollaborationRequest.countDocuments(filter),
      CollaborationRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "project",
          select: "name status category owner",
          populate: { path: "owner", select: "name avatar" },
        })
        .lean(),
    ]);

    return res.status(200).json({
      requests,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getPendingCount = async (req, res, next) => {
  try {
    const ownedProjects = await Project.find({ owner: req.user._id })
      .select("_id")
      .lean();
    if (ownedProjects.length === 0) return res.status(200).json({ count: 0 });

    const count = await CollaborationRequest.countDocuments({
      project: { $in: ownedProjects.map((p) => p._id) },
      status: "pending",
    });

    return res.status(200).json({ count });
  } catch (error) {
    return next(error);
  }
};
