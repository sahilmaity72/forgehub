import Showcase from "../models/Showcase.js";
import Project from "../models/Project.js";
import Like from "../models/Like.js";
import Bookmark from "../models/Bookmark.js";
import { isValidSlug } from "../utils/slug.js";
import {
  bookmark,
  like,
  unbookmark,
  unlike,
} from "../services/engagementService.js";
import { notifyAsync } from "../services/notificationService.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";
import { LIKE_MILESTONES } from "../utils/constants.js";
import { toPublicCard } from "../utils/showcaseMappers.js";
import { clampPage, totalPages } from "../utils/pagination.js";

async function isTeamMember(projectId, userId) {
  const project = await Project.findById(projectId)
    .select("owner members")
    .lean();
  if (!project) return false;
  const uid = String(userId);
  if (String(project.owner) === uid) return true;
  return (project.members || []).some((m) => String(m) === uid);
}

export const getViewerState = async (req, res, next) => {
  try {
    const rawSlugs = typeof req.query.slugs === "string" ? req.query.slugs : "";
    const slugs = rawSlugs
      .split(",")
      .map((s) => s.trim())
      .filter(isValidSlug)
      .slice(0, 24);

    if (slugs.length === 0) {
      return res.status(200).json({ liked: [], bookmarked: [] });
    }

    const showcases = await Showcase.find({
      slug: { $in: slugs },
      status: "published",
    })
      .select("_id slug")
      .lean();
    const idToSlug = new Map(showcases.map((s) => [String(s._id), s.slug]));
    const ids = showcases.map((s) => s._id);

    if (ids.length === 0) {
      return res.status(200).json({ liked: [], bookmarked: [] });
    }

    const [likedRows, bookmarkedRows] = await Promise.all([
      Like.find({ user: req.user._id, showcase: { $in: ids } }).select("showcase").lean(),
      Bookmark.find({ user: req.user._id, showcase: { $in: ids } }).select("showcase").lean(),
    ]);

    return res.status(200).json({
      liked: likedRows.map((r) => idToSlug.get(String(r.showcase))).filter(Boolean),
      bookmarked: bookmarkedRows.map((r) => idToSlug.get(String(r.showcase))).filter(Boolean),
    });
  } catch (error) {
    return next(error);
  }
};

export const likeShowcase = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!isValidSlug(slug)) return res.status(400).json({ message: "Invalid showcase slug" });

    const showcase = await Showcase.findOne({ slug, status: "published" }).lean();
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    if (await isTeamMember(showcase.project, req.user._id)) {
      return res.status(409).json({ message: "You can't like your own project" });
    }

    const result = await like(req.user._id, showcase._id);

    if (result.created && LIKE_MILESTONES.includes(result.likeCount)) {
      notifyAsync({
        recipients: [showcase.owner],
        type: "showcase:milestone",
        projectId: showcase.project,
        dedupeKey: dedupeKeys.milestone(showcase._id, result.likeCount),
        ctx: {
          projectId: String(showcase.project),
          projectName: showcase.title || "your showcase",
          slug: showcase.slug,
          count: result.likeCount,
        },
      });
    }

    return res.status(200).json({ liked: result.liked, likeCount: result.likeCount });
  } catch (error) {
    return next(error);
  }
};

export const unlikeShowcase = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!isValidSlug(slug)) return res.status(400).json({ message: "Invalid showcase slug" });

    const showcase = await Showcase.findOne({ slug, status: "published" }).lean();
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    const result = await unlike(req.user._id, showcase._id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

export const bookmarkShowcase = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!isValidSlug(slug)) return res.status(400).json({ message: "Invalid showcase slug" });

    const showcase = await Showcase.findOne({ slug, status: "published" }).select("_id").lean();
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    const result = await bookmark(req.user._id, showcase._id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

export const unbookmarkShowcase = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!isValidSlug(slug)) return res.status(400).json({ message: "Invalid showcase slug" });

    const showcase = await Showcase.findOne({ slug, status: "published" }).select("_id").lean();
    if (!showcase) return res.status(404).json({ message: "Showcase not found" });

    const result = await unbookmark(req.user._id, showcase._id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

export const getMyBookmarks = async (req, res, next) => {
  try {
    const { page, limit, skip } = clampPage(req.query.page, req.query.limit, {
      maxPage: 100,
      maxLimit: 24,
    });
    const filter = { user: req.user._id };

    const [total, rows] = await Promise.all([
      Bookmark.countDocuments(filter),
      Bookmark.find(filter)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "showcase",
          populate: { path: "owner", select: "name avatar" },
        })
        .lean(),
    ]);

    const items = [];
    let skipped = 0;
    for (const row of rows) {
      if (!row.showcase || row.showcase.status !== "published") {
        skipped += 1;
        continue;
      }
      items.push(toPublicCard(row.showcase, row.showcase.owner));
    }

    return res.status(200).json({
      items,
      skipped,
      page,
      limit,
      total,
      totalPages: totalPages(total, limit),
    });
  } catch (error) {
    return next(error);
  }
};
