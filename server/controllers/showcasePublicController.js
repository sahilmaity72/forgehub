import Showcase from "../models/Showcase.js";
import Project from "../models/Project.js";
import { isValidSlug } from "../utils/slug.js";
import { validateShowcaseListQuery } from "../utils/showcaseValidators.js";
import { toPublicCard, toPublicDetail } from "../utils/showcaseMappers.js";
import { totalPages } from "../utils/pagination.js";

const PUBLIC_CACHE_HEADER = "public, max-age=60";

export const listShowcases = async (req, res, next) => {
  try {
    const { q, category, tech, sort, page, limit, skip } =
      validateShowcaseListQuery(req.query);

    // Hard-coded status: "published" — NEVER accept status from client query params.
    const filter = { status: "published" };
    if (q) filter.$text = { $search: q };
    if (category) filter.category = category;
    if (tech) filter.techStack = { $in: tech };

    const sortSpec =
      sort === "popular"
        ? { likeCount: -1, _id: -1 }
        : { publishedAt: -1, _id: -1 };

    const [total, docs] = await Promise.all([
      Showcase.countDocuments(filter),
      Showcase.find(filter)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .populate("owner", "name avatar")
        .lean(),
    ]);

    res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
    return res.status(200).json({
      items: docs.map((doc) => toPublicCard(doc, doc.owner)),
      page,
      limit,
      total,
      totalPages: totalPages(total, limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const featuredShowcases = async (req, res, next) => {
  try {
    let docs = await Showcase.find({ status: "published", featured: true })
      .sort({ publishedAt: -1, _id: -1 })
      .limit(6)
      .populate("owner", "name avatar")
      .lean();

    if (docs.length === 0) {
      docs = await Showcase.find({ status: "published" })
        .sort({ publishedAt: -1, _id: -1 })
        .limit(6)
        .populate("owner", "name avatar")
        .lean();
    }

    res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
    return res.status(200).json({
      items: docs.map((doc) => toPublicCard(doc, doc.owner)),
    });
  } catch (error) {
    return next(error);
  }
};

export const getShowcase = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!isValidSlug(slug)) {
      return res.status(400).json({ message: "Invalid showcase slug" });
    }

    const showcase = await Showcase.findOne({ slug, status: "published" })
      .populate("owner", "name avatar")
      .lean();

    // Return 404 (not 403) for draft, hidden, or unknown slugs so existence isn't leaked.
    if (!showcase) {
      return res.status(404).json({ message: "Showcase not found" });
    }

    const project = await Project.findById(showcase.project)
      .select("githubRepo updatedAt memberRoles members")
      .populate("members", "name avatar")
      .lean();

    res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
    return res.status(200).json(
      toPublicDetail(showcase, project, project?.members || [], showcase.owner)
    );
  } catch (error) {
    return next(error);
  }
};
