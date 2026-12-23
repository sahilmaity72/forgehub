import mongoose from "mongoose";
import Project from "../models/Project.js";
import CollaborationRequest from "../models/CollaborationRequest.js";
import Showcase from "../models/Showcase.js";
import { parseGithubRepo } from "../utils/githubParsers.js";
import { fetchRepo, fetchRepoLanguages } from "../services/githubService.js";
import { deleteProjectCascade } from "../services/projectCascade.js";
import { emitToProject } from "../services/realtime.js";
import { EVENTS } from "../sockets/events.js";
import { sendGithubError } from "./githubController.js";
import { validateProjectInput } from "../utils/projectValidators.js";
import { buildProjectQuery } from "../utils/projectQueryBuilder.js";
import {
  MAX_MATCH_CANDIDATES,
  PROJECT_LIST_FIELDS,
  getCompatibilityDetail,
  getCompatibilityScore,
} from "../utils/matchingHelpers.js";

function withMemberCount(doc) {
  return {
    ...doc,
    memberCount: Array.isArray(doc.members) ? doc.members.length : 0,
  };
}

export const createProject = async (req, res, next) => {
  try {
    const { data, error } = validateProjectInput(req.body);
    if (error) return res.status(400).json({ message: error });

    // Owner and initial member always come from the verified JWT, never req.body.
    // Keep members and memberRoles in sync right from creation.
    const project = await Project.create({
      ...data,
      owner: req.user._id,
      members: [req.user._id],
      memberRoles: [{ user: req.user._id, role: "other" }],
    });

    await project.populate("owner", "name avatar");
    return res.status(201).json(project);
  } catch (error) {
    return next(error);
  }
};

export const listProjects = async (req, res, next) => {
  try {
    const { filter, sort, page, limit, skip } = buildProjectQuery(req.query);
    let total = await Project.countDocuments(filter);
    let projects;

    if (sort === "match") {
      // Trade-off: MongoDB cannot sort by a derived per-user score, so we cap
      // the candidate set at 200 recent matching docs, score them in memory,
      // and paginate the sorted slice.
      const candidates = await Project.find(filter)
        .select(PROJECT_LIST_FIELDS)
        .sort({ createdAt: -1 })
        .limit(MAX_MATCH_CANDIDATES)
        .populate("owner", "name avatar")
        .lean();

      const scored = candidates.map((doc) => ({
        ...withMemberCount(doc),
        compatibility: getCompatibilityScore(req.user, doc),
      }));

      scored.sort((a, b) => {
        if (a.compatibility === null && b.compatibility !== null) return 1;
        if (a.compatibility !== null && b.compatibility === null) return -1;
        const diff = (b.compatibility ?? 0) - (a.compatibility ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      total = scored.length;
      projects = scored.slice(skip, skip + limit);
    } else if (sort === "popular") {
      // memberCount is a virtual, so aggregate computes $size for accurate sorting.
      const docs = await Project.aggregate([
        { $match: filter },
        { $addFields: { memberCount: { $size: "$members" } } },
        { $sort: { memberCount: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: "users",
            localField: "owner",
            foreignField: "_id",
            as: "owner",
            pipeline: [{ $project: { name: 1, avatar: 1 } }],
          },
        },
        { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
      ]);

      // Score only the projects on this returned page, never the full collection.
      projects = docs.map((doc) => ({
        ...doc,
        compatibility: getCompatibilityScore(req.user, doc),
      }));
    } else {
      const sortOrder = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
      const docs = await Project.find(filter)
        .select(PROJECT_LIST_FIELDS)
        .sort(sortOrder)
        .skip(skip)
        .limit(limit)
        .populate("owner", "name avatar")
        .lean();
      // .lean() skips Mongoose virtuals, so attach memberCount and page scores manually.
      projects = docs.map((doc) => ({
        ...withMemberCount(doc),
        compatibility: getCompatibilityScore(req.user, doc),
      }));
    }

    return res.status(200).json({
      projects,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getRecommendedProjects = async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Math.min(20, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 6));

    // Bounded candidate set: recruiting projects with free slots I am not in.
    const candidates = await Project.find({
      status: "recruiting",
      owner: { $ne: req.user._id },
      members: { $ne: req.user._id },
      $expr: { $lt: [{ $size: "$members" }, "$maxTeamSize"] },
    })
      .select(PROJECT_LIST_FIELDS)
      .sort({ createdAt: -1 })
      .limit(MAX_MATCH_CANDIDATES)
      .populate("owner", "name avatar")
      .lean();

    const scored = candidates
      .map((doc) => ({
        ...withMemberCount(doc),
        compatibility: getCompatibilityScore(req.user, doc),
      }))
      .sort((a, b) => {
        const diff = (b.compatibility ?? 0) - (a.compatibility ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      })
      .slice(0, limit);

    return res.status(200).json({ projects: scored });
  } catch (error) {
    return next(error);
  }
};

export const getProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id)
      .populate("owner", "name avatar")
      .populate("members", "name avatar skills");

    if (!project) return res.status(404).json({ message: "Project not found" });

    const isOwner = project.owner._id.equals(req.user._id);
    const isMember = project.members.some((m) => m._id.equals(req.user._id));
    const [latestRequest, requestCount, publishedShowcase] = await Promise.all([
      CollaborationRequest.findOne({
        project: project._id,
        applicant: req.user._id,
      })
        .sort({ createdAt: -1 })
        .select("_id status")
        .lean(),
      CollaborationRequest.countDocuments({
        project: project._id,
        applicant: req.user._id,
      }),
      Showcase.findOne({ project: project._id, status: "published" })
        .select("slug")
        .lean(),
    ]);

    const payload = {
      ...project.toObject({ virtuals: true }),
      showcaseSlug: publishedShowcase?.slug || null,
      compatibility: getCompatibilityDetail(req.user, project),
      viewer: {
        isOwner,
        isMember,
        request: latestRequest
          ? { _id: latestRequest._id, status: latestRequest.status }
          : null,
        requestCount,
      },
    };
    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
};

export const getMyProjects = async (req, res, next) => {
  try {
    const docs = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate("owner", "name avatar")
      .lean();

    const projects = docs.map((doc) => {
      const ownerId = doc.owner?._id || doc.owner;
      const myRole = String(ownerId) === String(req.user._id) ? "owner" : "member";
      return { ...withMemberCount(doc), myRole };
    });

    return res.status(200).json({ projects });
  } catch (error) {
    return next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const existing = await Project.findById(id).select("owner members githubRepo");
    if (!existing) return res.status(404).json({ message: "Project not found" });

    if (!existing.owner.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the project owner can edit this project" });
    }

    const { data, error } = validateProjectInput(req.body, { isPartial: true });
    if (error) return res.status(400).json({ message: error });

    if (data.maxTeamSize !== undefined && data.maxTeamSize < existing.members.length) {
      return res.status(400).json({
        message: `maxTeamSize cannot be less than current member count (${existing.members.length})`,
      });
    }

    // Clear verification timestamp if the repository URL was edited directly.
    if (
      data.githubRepo !== undefined &&
      data.githubRepo !== (existing.githubRepo || "")
    ) {
      data.githubRepoVerifiedAt = null;
    }

    // Atomic guard: prevents a concurrent acceptRequest from pushing members
    // past the newly lowered maxTeamSize between read and write.
    const filter = { _id: id, owner: req.user._id };
    if (data.maxTeamSize !== undefined) {
      filter.$expr = { $lte: [{ $size: "$members" }, data.maxTeamSize] };
    }

    const updated =
      Object.keys(data).length === 0
        ? await Project.findById(id)
        : await Project.findOneAndUpdate(
            filter,
            { $set: data },
            { returnDocument: "after", runValidators: true }
          );

    if (!updated) {
      const latest = await Project.findById(id).select("owner members");
      if (!latest) return res.status(404).json({ message: "Project not found" });
      if (!latest.owner.equals(req.user._id)) {
        return res.status(403).json({ message: "Only the project owner can edit this project" });
      }
      return res.status(400).json({
        message: `maxTeamSize cannot be less than current member count (${latest.members.length})`,
      });
    }

    if (data.category !== undefined) {
      await Showcase.updateOne(
        { project: updated._id },
        { $set: { category: data.category } }
      ).catch(() => {});
    }

    await updated.populate("owner", "name avatar");
    await updated.populate("members", "name avatar skills");

    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const existing = await Project.findById(id).select("owner");
    if (!existing) return res.status(404).json({ message: "Project not found" });

    if (!existing.owner.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the project owner can delete this project" });
    }

    // Delete the project atomically first (owner-scoped) so a failed delete
    // never removes its collaboration requests or tasks.
    const deleted = await Project.findOneAndDelete({
      _id: id,
      owner: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Notify any active workspace/chat sockets before cascading deletes.
    emitToProject(deleted._id, EVENTS.ROOM_KICKED, {
      projectId: String(deleted._id),
    });

    await deleteProjectCascade(deleted);

    return res.status(200).json({ message: "Project deleted" });
  } catch (error) {
    return next(error);
  }
};

export const connectProjectGithub = async (req, res, next) => {
  try {
    const parsed = parseGithubRepo(req.body?.repo);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
      await fetchRepo(parsed.owner, parsed.repo);
    } catch (err) {
      if (err?.code === "NOT_FOUND") {
        return res
          .status(404)
          .json({ message: "Repository not found or not public" });
      }
      return sendGithubError(res, err, next);
    }

    const updated = await Project.findByIdAndUpdate(
      req.project._id,
      {
        $set: {
          githubRepo: parsed.url,
          githubRepoVerifiedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const disconnectProjectGithub = async (req, res, next) => {
  try {
    const updated = await Project.findByIdAndUpdate(
      req.project._id,
      { $set: { githubRepo: "", githubRepoVerifiedAt: null } },
      { returnDocument: "after" }
    );
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const getProjectGithub = async (req, res, next) => {
  try {
    const repoUrl = req.project.githubRepo || "";
    if (!repoUrl) {
      return res.status(200).json({ connected: false });
    }

    const parsed = parseGithubRepo(repoUrl);
    if (parsed.error) {
      return res.status(200).json({ connected: false });
    }

    const [repoRes, langRes] = await Promise.all([
      fetchRepo(parsed.owner, parsed.repo),
      fetchRepoLanguages(parsed.owner, parsed.repo),
    ]);

    return res.status(200).json({
      connected: true,
      verified: Boolean(req.project.githubRepoVerifiedAt),
      repo: repoRes.data,
      languages: langRes.data,
      meta: {
        ...repoRes.meta,
        stale: Boolean(repoRes.meta?.stale || langRes.meta?.stale),
      },
    });
  } catch (err) {
    return sendGithubError(res, err, next);
  }
};
