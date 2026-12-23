import User from "../models/User.js";
import Project from "../models/Project.js";
import Showcase from "../models/Showcase.js";
import Report from "../models/Report.js";
import AuditLog from "../models/AuditLog.js";
import { toAuditEntry } from "../utils/adminMappers.js";
import { validateAuditQuery } from "../utils/adminValidators.js";
import { createTtlCache, fillDailySeries } from "../utils/stats.js";

const statsCache = createTtlCache({ ttlMs: 60 * 1000 });
const DAY_MS = 24 * 60 * 60 * 1000;

function groupByDatePipeline(since) {
  return [
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" },
        },
        count: { $sum: 1 },
      },
    },
    { $project: { _id: 0, date: "$_id", count: 1 } },
    { $sort: { date: 1 } },
  ];
}

// Uses Promise.all instead of one giant $facet because metrics span 4 collections.
async function computeStats() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY_MS);
  const thirtyDaysAgo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 29 * DAY_MS
  );

  const [
    totalUsers,
    suspendedUsers,
    totalProjects,
    completedProjects,
    activeTeams,
    publishedShowcases,
    openReports,
    activeUsers7d,
    newUsers7d,
    signupRows,
    projectRows,
    projectsByStatus,
    projectsByCategory,
    usersByExperience,
    topSkills,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ status: "suspended" }),
    Project.countDocuments({}),
    Project.countDocuments({ status: "completed" }),
    Project.countDocuments({
      status: { $ne: "completed" },
      $expr: { $gte: [{ $size: "$members" }, 2] },
    }),
    Showcase.countDocuments({ status: "published" }),
    Report.countDocuments({ status: "open" }),
    User.countDocuments({ lastActiveAt: { $gte: sevenDaysAgo } }),
    User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    User.aggregate(groupByDatePipeline(thirtyDaysAgo)),
    Project.aggregate(groupByDatePipeline(thirtyDaysAgo)),
    Project.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, key: "$_id", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Project.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $project: { _id: 0, key: "$_id", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    User.aggregate([
      { $group: { _id: "$experienceLevel", count: { $sum: 1 } } },
      { $project: { _id: 0, key: "$_id", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    User.aggregate([
      { $unwind: "$skills" },
      { $group: { _id: "$skills", count: { $sum: 1 } } },
      { $project: { _id: 0, key: "$_id", count: 1 } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  return {
    counts: {
      totalUsers,
      suspendedUsers,
      totalProjects,
      completedProjects,
      activeTeams,
      publishedShowcases,
      openReports,
      activeUsers7d,
      newUsers7d,
    },
    series: {
      signups: fillDailySeries(signupRows, 30, now),
      projectsCreated: fillDailySeries(projectRows, 30, now),
    },
    distributions: {
      projectsByStatus,
      projectsByCategory,
      usersByExperience,
      topSkills,
    },
    generatedAt: now.toISOString(),
  };
}

export const getAdminStats = async (_req, res, next) => {
  try {
    const data = await statsCache.getOrCompute("overview", computeStats);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
};

export const getAuditLog = async (req, res, next) => {
  try {
    const { action, actor, before, limit } = validateAuditQuery(req.query);
    const filter = {};
    if (action) filter.action = action;
    if (actor) filter.actor = actor;
    if (before) filter._id = { $lt: before };

    const docs = await AuditLog.find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate("actor", "name")
      .lean();

    const hasMore = docs.length > limit;
    const sliced = hasMore ? docs.slice(0, limit) : docs;
    const nextCursor = hasMore ? String(sliced[sliced.length - 1]._id) : null;

    return res.status(200).json({
      items: sliced.map(toAuditEntry),
      nextCursor,
      hasMore,
    });
  } catch (error) {
    return next(error);
  }
};
