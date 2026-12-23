import mongoose from "mongoose";
import Project from "../models/Project.js";
import ProjectBookmark from "../models/ProjectBookmark.js";
import ProjectView from "../models/ProjectView.js";
import User from "../models/User.js";
import CollaborationRequest from "../models/CollaborationRequest.js";
import Showcase from "../models/Showcase.js";
import { parseGithubRepo } from "../utils/githubParsers.js";
import { fetchRepo, fetchRepoLanguages } from "../services/githubService.js";
import { deleteProjectCascade } from "../services/projectCascade.js";
import { calculateDeveloperMatch } from "../services/matchingService.js";
import { emitToProject } from "../services/realtime.js";
import { EVENTS } from "../sockets/events.js";
import { sendGithubError } from "./githubController.js";
import { validateProjectInput } from "../utils/projectValidators.js";
import { buildProjectQuery } from "../utils/projectQueryBuilder.js";
import { makeSlug } from "../utils/slug.js";
import { computeTrendingScore, getUtcDayKey } from "../utils/trendingScore.js";
import {
  MAX_MATCH_CANDIDATES,
  PROJECT_LIST_FIELDS,
  PUBLIC_PROJECT_FILTER,
  getCompatibilityDetail,
  getCompatibilityScore,
  getProjectMatchDetail,
  getProjectMatchSummary,
  isProjectPubliclyVisible,
  isUserInProject,
} from "../utils/matchingHelpers.js";

const MS_7_DAYS = 7 * 24 * 60 * 60 * 1000;

function withProjectCounts(doc) {
  const memberCount = Array.isArray(doc.members) ? doc.members.length : 0;
  return {
    ...doc,
    memberCount,
    availablePositions: Math.max(0, (doc.maxTeamSize || 0) - memberCount),
  };
}

async function getBookmarkedProjectIds(userId, projectIds) {
  if (!userId || !projectIds.length) return new Set();
  const rows = await ProjectBookmark.find({
    user: userId,
    project: { $in: projectIds },
  })
    .select("project")
    .lean();
  return new Set(rows.map((r) => String(r.project)));
}

async function enrichTrendingProjects(docs, now = Date.now()) {
  if (!docs.length) return [];
  const ids = docs.map((d) => d._id);
  const since = new Date(now - MS_7_DAYS);

  const [viewRows, requestRows] = await Promise.all([
    ProjectView.aggregate([
      { $match: { project: { $in: ids }, createdAt: { $gte: since } } },
      { $group: { _id: "$project", count: { $sum: 1 } } },
    ]),
    CollaborationRequest.aggregate([
      { $match: { project: { $in: ids }, createdAt: { $gte: since } } },
      { $group: { _id: "$project", count: { $sum: 1 } } },
    ]),
  ]);

  const viewsById = new Map(viewRows.map((r) => [String(r._id), r.count]));
  const reqsById = new Map(requestRows.map((r) => [String(r._id), r.count]));

  return docs.map((doc) => {
    const idStr = String(doc._id);
    const enriched = withProjectCounts(doc);
    const trendingScore = computeTrendingScore(
      {
        recentViews: viewsById.get(idStr) || 0,
        bookmarkCount: doc.bookmarkCount || 0,
        recentRequests: reqsById.get(idStr) || 0,
        memberCount: enriched.memberCount,
        lastActivityAt: doc.lastActivityAt || doc.updatedAt || doc.createdAt,
        createdAt: doc.createdAt,
      },
      now
    );
    return { ...enriched, trendingScore };
  });
}

export const createProject = async (req, res, next) => {
  try {
    const { data, error } = validateProjectInput(req.body);
    if (error) return res.status(400).json({ message: error });

    // Owner and initial member always come from the verified JWT, never req.body.
    // Keep members and memberRoles in sync right from creation.
    const project = await Project.create({
      ...data,
      slug: makeSlug(data.name),
      lastActivityAt: new Date(),
      owner: req.user._id,
      members: [req.user._id],
      memberRoles: [{ user: req.user._id, role: "other" }],
    });

    await project.populate("owner", "name username avatar");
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
      // MongoDB cannot sort by a per-user derived score, so cap candidates at 200,
      // score with the Phase 3 40/25/15/10/10 engine, and paginate the slice.
      const candidates = await Project.find(filter)
        .select(PROJECT_LIST_FIELDS)
        .sort({ createdAt: -1 })
        .limit(MAX_MATCH_CANDIDATES)
        .populate("owner", "name username avatar")
        .lean();

      const scored = candidates.map((doc) => ({
        ...withProjectCounts(doc),
        compatibility: getCompatibilityScore(req.user, doc),
        match: getProjectMatchSummary(req.user, doc),
      }));

      scored.sort((a, b) => {
        if (a.match === null && b.match !== null) return 1;
        if (a.match !== null && b.match === null) return -1;
        const diff = (b.match?.score ?? 0) - (a.match?.score ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      total = scored.length;
      projects = scored.slice(skip, skip + limit);
    } else if (sort === "trending") {
      const candidates = await Project.find(filter)
        .select(PROJECT_LIST_FIELDS)
        .sort({ lastActivityAt: -1, createdAt: -1 })
        .limit(MAX_MATCH_CANDIDATES)
        .populate("owner", "name username avatar")
        .lean();

      const enriched = await enrichTrendingProjects(candidates);
      enriched.sort((a, b) => {
        const diff = (b.trendingScore ?? 0) - (a.trendingScore ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      total = enriched.length;
      projects = enriched.slice(skip, skip + limit).map((doc) => ({
        ...doc,
        compatibility: getCompatibilityScore(req.user, doc),
        match: getProjectMatchSummary(req.user, doc),
      }));
    } else if (sort === "popular") {
      // memberCount is a virtual, so aggregate computes $size for accurate sorting.
      const docs = await Project.aggregate([
        { $match: filter },
        { $addFields: { memberCount: { $size: "$members" } } },
        { $sort: { memberCount: -1, bookmarkCount: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: "users",
            localField: "owner",
            foreignField: "_id",
            as: "owner",
            pipeline: [{ $project: { name: 1, username: 1, avatar: 1 } }],
          },
        },
        { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
      ]);

      // Score only the projects on this returned page, never the full collection.
      projects = docs.map((doc) => ({
        ...withProjectCounts(doc),
        compatibility: getCompatibilityScore(req.user, doc),
        match: getProjectMatchSummary(req.user, doc),
      }));
    } else {
      const sortOrder = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
      const docs = await Project.find(filter)
        .select(PROJECT_LIST_FIELDS)
        .sort(sortOrder)
        .skip(skip)
        .limit(limit)
        .populate("owner", "name username avatar")
        .lean();
      // .lean() skips Mongoose virtuals, so attach counts and page scores manually.
      projects = docs.map((doc) => ({
        ...withProjectCounts(doc),
        compatibility: getCompatibilityScore(req.user, doc),
        match: getProjectMatchSummary(req.user, doc),
      }));
    }

    const bookmarkedIds = await getBookmarkedProjectIds(
      req.user._id,
      projects.map((p) => p._id)
    );
    const result = projects.map((p) => ({
      ...p,
      isBookmarked: bookmarkedIds.has(String(p._id)),
    }));

    return res.status(200).json({
      projects: result,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getTrendingProjects = async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Math.min(20, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 6));

    const candidates = await Project.find(PUBLIC_PROJECT_FILTER)
      .select(PROJECT_LIST_FIELDS)
      .sort({ lastActivityAt: -1, createdAt: -1 })
      .limit(MAX_MATCH_CANDIDATES)
      .populate("owner", "name username avatar")
      .lean();

    const enriched = await enrichTrendingProjects(candidates);
    enriched.sort((a, b) => {
      const diff = (b.trendingScore ?? 0) - (a.trendingScore ?? 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const top = enriched.slice(0, limit);
    const bookmarkedIds = await getBookmarkedProjectIds(
      req.user._id,
      top.map((p) => p._id)
    );

    const projects = top.map((doc) => ({
      ...doc,
      isBookmarked: bookmarkedIds.has(String(doc._id)),
      compatibility: getCompatibilityScore(req.user, doc),
      match: getProjectMatchSummary(req.user, doc),
    }));

    return res.status(200).json({ projects });
  } catch (error) {
    return next(error);
  }
};

export const getRecommendedProjects = async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Math.min(20, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 6));

    // Bounded candidate set: public, published, recruiting projects with open slots.
    const candidates = await Project.find({
      ...PUBLIC_PROJECT_FILTER,
      status: "recruiting",
      owner: { $ne: req.user._id },
      members: { $ne: req.user._id },
      $expr: { $lt: [{ $size: "$members" }, "$maxTeamSize"] },
    })
      .select(PROJECT_LIST_FIELDS)
      .sort({ createdAt: -1 })
      .limit(MAX_MATCH_CANDIDATES)
      .populate("owner", "name username avatar")
      .lean();

    const scored = candidates
      .map((doc) => ({
        ...withProjectCounts(doc),
        compatibility: getCompatibilityScore(req.user, doc),
        match: getProjectMatchSummary(req.user, doc),
      }))
      .sort((a, b) => {
        const diff = (b.match?.score ?? 0) - (a.match?.score ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      })
      .slice(0, limit);

    const bookmarkedIds = await getBookmarkedProjectIds(
      req.user._id,
      scored.map((p) => p._id)
    );

    return res.status(200).json({
      projects: scored.map((p) => ({
        ...p,
        isBookmarked: bookmarkedIds.has(String(p._id)),
      })),
    });
  } catch (error) {
    return next(error);
  }
};

export const getRecommendedDevelopers = async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Math.min(20, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 6));

    const project = req.project;
    const memberIds = (project.members || []).map((m) => m._id || m);

    const existingTeamUsers = await User.find({ _id: { $in: memberIds } })
      .select("skills")
      .lean();
    const existingTeamSkills = existingTeamUsers.flatMap((u) => u.skills || []);

    // Never recommend existing members, suspended users, or non-discoverable profiles.
    const candidates = await User.find({
      status: "active",
      "privacy.isDiscoverable": { $ne: false },
      _id: { $nin: memberIds },
    })
      .select(
        "name username avatar headline currentRole location skills skillDetails interests experienceLevel availability preferredRoles preferredCategories collabPreferences privacy"
      )
      .limit(MAX_MATCH_CANDIDATES)
      .lean();

    const scored = candidates
      .map((dev) => {
        const result = calculateDeveloperMatch(dev, project, existingTeamSkills);
        const showLocation = dev.privacy?.showLocation ?? true;
        return {
          developer: {
            _id: dev._id,
            name: dev.name,
            username: dev.username || "",
            avatar: dev.avatar || "",
            headline: dev.headline || "",
            currentRole: dev.currentRole || "",
            location: showLocation ? dev.location || "" : "",
            experienceLevel: dev.experienceLevel || "beginner",
            availability: dev.availability || "available",
            collabPreferences: {
              openToCollab: Boolean(dev.collabPreferences?.openToCollab),
              lookingForTeammates: Boolean(dev.collabPreferences?.lookingForTeammates),
              shortTerm: Boolean(dev.collabPreferences?.shortTerm),
              longTerm: Boolean(dev.collabPreferences?.longTerm),
              openSource: Boolean(dev.collabPreferences?.openSource),
            },
            skills: dev.skills || [],
          },
          score: result.score,
          matchedSkills: result.matchedSkills,
          missingSkills: result.missingSkills,
          fillsTeamGaps: result.fillsTeamGaps,
          reasons: result.reasons,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return res.status(200).json({ developers: scored });
  } catch (error) {
    return next(error);
  }
};

export const publishProject = async (req, res, next) => {
  try {
    const updated = await Project.findByIdAndUpdate(
      req.project._id,
      { $set: { isPublished: true, lastActivityAt: new Date() } },
      { returnDocument: "after" }
    )
      .populate("owner", "name username avatar")
      .populate("members", "name username avatar skills");
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const unpublishProject = async (req, res, next) => {
  try {
    const updated = await Project.findByIdAndUpdate(
      req.project._id,
      { $set: { isPublished: false, lastActivityAt: new Date() } },
      { returnDocument: "after" }
    )
      .populate("owner", "name username avatar")
      .populate("members", "name username avatar skills");
    return res.status(200).json(updated);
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
      .populate("owner", "name username avatar")
      .populate("members", "name username avatar skills");

    if (!project) return res.status(404).json({ message: "Project not found" });

    const isOwner = project.owner._id.equals(req.user._id);
    const isMember = project.members.some((m) => m._id.equals(req.user._id));

    // Draft and private projects are strictly hidden from non-members (404, not 403).
    if (!isProjectPubliclyVisible(project) && !isOwner && !isMember) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Deduplicated daily view tracking for non-owner viewers.
    if (!isOwner && isProjectPubliclyVisible(project)) {
      ProjectView.create({
        project: project._id,
        user: req.user._id,
        dayKey: getUtcDayKey(),
      })
        .then(() =>
          Project.updateOne({ _id: project._id }, { $inc: { viewCount: 1 } })
        )
        .catch(() => {});
    }

    const [latestRequest, requestCount, publishedShowcase, bookmarkedRow] =
      await Promise.all([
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
        ProjectBookmark.exists({ project: project._id, user: req.user._id }),
      ]);

    const payload = {
      ...project.toObject({ virtuals: true }),
      showcaseSlug: publishedShowcase?.slug || null,
      isBookmarked: Boolean(bookmarkedRow),
      compatibility: getCompatibilityDetail(req.user, project),
      match: getProjectMatchDetail(req.user, project),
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
      return { ...withProjectCounts(doc), myRole };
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
            { $set: { ...data, lastActivityAt: new Date() } },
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
