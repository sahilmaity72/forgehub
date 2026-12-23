import mongoose from "mongoose";
import Project from "../models/Project.js";
import ProjectBookmark from "../models/ProjectBookmark.js";
import { parsePagination } from "../utils/pagination.js";
import {
  PROJECT_LIST_FIELDS,
  getCompatibilityScore,
  getProjectMatchSummary,
  isProjectPubliclyVisible,
  isUserInProject,
} from "../utils/matchingHelpers.js";

function withProjectCounts(doc) {
  const memberCount = Array.isArray(doc.members) ? doc.members.length : 0;
  return {
    ...doc,
    memberCount,
    availablePositions: Math.max(0, (doc.maxTeamSize || 0) - memberCount),
  };
}

export const bookmarkProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id).select(
      "owner members visibility isPublished bookmarkCount"
    );
    if (!project) return res.status(404).json({ message: "Project not found" });

    // Return 404 (not 403) so private drafts cannot be probed by ID.
    if (
      !isProjectPubliclyVisible(project) &&
      !isUserInProject(req.user._id, project)
    ) {
      return res.status(404).json({ message: "Project not found" });
    }

    let created = false;
    try {
      await ProjectBookmark.create({ project: project._id, user: req.user._id });
      created = true;
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }

    let bookmarkCount = project.bookmarkCount || 0;
    if (created) {
      const updated = await Project.findByIdAndUpdate(
        project._id,
        { $inc: { bookmarkCount: 1 } },
        { returnDocument: "after", projection: { bookmarkCount: 1 } }
      );
      bookmarkCount = updated?.bookmarkCount ?? bookmarkCount + 1;
    }

    return res.status(200).json({ bookmarked: true, bookmarkCount });
  } catch (error) {
    return next(error);
  }
};

export const unbookmarkProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const removed = await ProjectBookmark.findOneAndDelete({
      project: id,
      user: req.user._id,
    });

    if (removed) {
      await Project.updateOne(
        { _id: id, bookmarkCount: { $gt: 0 } },
        { $inc: { bookmarkCount: -1 } }
      );
    }

    const project = await Project.findById(id).select("bookmarkCount").lean();
    return res.status(200).json({
      bookmarked: false,
      bookmarkCount: project ? Math.max(0, project.bookmarkCount || 0) : 0,
    });
  } catch (error) {
    return next(error);
  }
};

export const listSavedProjects = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const bookmarks = await ProjectBookmark.find({ user: req.user._id })
      .sort({ _id: -1 })
      .select("project createdAt")
      .lean();

    if (bookmarks.length === 0) {
      return res.status(200).json({
        projects: [],
        page,
        limit,
        total: 0,
        totalPages: 0,
        skipped: 0,
      });
    }

    const projectIds = bookmarks.map((b) => b.project);
    const docs = await Project.find({ _id: { $in: projectIds } })
      .select(PROJECT_LIST_FIELDS)
      .populate("owner", "name username avatar")
      .lean();

    const byId = new Map(docs.map((doc) => [String(doc._id), doc]));
    const accessible = [];
    let skipped = 0;

    for (const bookmark of bookmarks) {
      const doc = byId.get(String(bookmark.project));
      if (
        !doc ||
        (!isProjectPubliclyVisible(doc) && !isUserInProject(req.user._id, doc))
      ) {
        skipped += 1;
        continue;
      }
      accessible.push({
        ...withProjectCounts(doc),
        isBookmarked: true,
        bookmarkedAt: bookmark.createdAt,
        compatibility: getCompatibilityScore(req.user, doc),
        match: getProjectMatchSummary(req.user, doc),
      });
    }

    const total = accessible.length;
    const paged = accessible.slice(skip, skip + limit);

    return res.status(200).json({
      projects: paged,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      skipped,
    });
  } catch (error) {
    return next(error);
  }
};
