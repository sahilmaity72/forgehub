import User from "../models/User.js";
import { parsePagination } from "../utils/pagination.js";
import { escapeRegExp } from "../utils/escapeRegExp.js";

const DISCOVERY_FIELDS =
  "name username avatar headline location currentRole bio skills skillDetails interests experienceLevel availability preferredRoles preferredCategories preferredTeamSize remotePreference weeklyHours collabPreferences privacy githubUsername githubLinkedAt createdAt";

function parseCsvTags(raw) {
  if (typeof raw !== "string") return [];
  const seen = new Set();
  const list = [];
  for (const part of raw.split(",")) {
    const tag = part.trim().toLowerCase();
    if (tag.length >= 1 && tag.length <= 30 && !seen.has(tag)) {
      seen.add(tag);
      list.push(tag);
      if (list.length >= 20) break;
    }
  }
  return list;
}

function shapeDiscoveryCard(doc) {
  const showLocation = doc.privacy?.showLocation ?? true;
  const showGithub = doc.privacy?.showGithub ?? true;

  return {
    _id: doc._id,
    name: doc.name,
    username: doc.username || "",
    avatar: doc.avatar || "",
    headline: doc.headline || "",
    location: showLocation ? doc.location || "" : "",
    currentRole: doc.currentRole || "",
    bio: doc.bio || "",
    skills: doc.skills || [],
    interests: doc.interests || [],
    experienceLevel: doc.experienceLevel || "beginner",
    availability: doc.availability || "available",
    preferredRoles: doc.preferredRoles || [],
    preferredCategories: doc.preferredCategories || [],
    preferredTeamSize: doc.preferredTeamSize ?? null,
    remotePreference: doc.remotePreference || "",
    weeklyHours: doc.weeklyHours ?? null,
    collabPreferences: {
      openToCollab: Boolean(doc.collabPreferences?.openToCollab),
      lookingForTeammates: Boolean(doc.collabPreferences?.lookingForTeammates),
      shortTerm: Boolean(doc.collabPreferences?.shortTerm),
      longTerm: Boolean(doc.collabPreferences?.longTerm),
      openSource: Boolean(doc.collabPreferences?.openSource),
    },
    githubUsername: showGithub ? doc.githubUsername || "" : "",
    githubLinkedAt: showGithub ? doc.githubLinkedAt || null : null,
    createdAt: doc.createdAt,
  };
}

export const listDevelopers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const andClauses = [
      { status: "active" },
      { "privacy.isDiscoverable": { $ne: false } },
      { _id: { $ne: req.user._id } },
    ];

    if (typeof req.query.search === "string") {
      const search = req.query.search.trim().slice(0, 60);
      if (search) {
        const rx = new RegExp(escapeRegExp(search), "i");
        andClauses.push({
          $or: [{ name: rx }, { username: rx }, { headline: rx }, { currentRole: rx }],
        });
      }
    }

    const skills = parseCsvTags(req.query.skills);
    if (skills.length > 0) {
      andClauses.push({ skills: { $in: skills } });
    }

    const interests = parseCsvTags(req.query.interests);
    if (interests.length > 0) {
      andClauses.push({ interests: { $in: interests } });
    }

    if (
      typeof req.query.experienceLevel === "string" &&
      ["beginner", "intermediate", "advanced"].includes(req.query.experienceLevel)
    ) {
      andClauses.push({ experienceLevel: req.query.experienceLevel });
    }

    if (
      typeof req.query.availability === "string" &&
      ["available", "limited", "unavailable"].includes(req.query.availability)
    ) {
      andClauses.push({ availability: req.query.availability });
    }

    // Privacy-safe location filtering: NEVER match developers who hid their location,
    // otherwise a caller could probe hidden cities via query filters.
    if (typeof req.query.location === "string") {
      const loc = req.query.location.trim().slice(0, 60);
      if (loc) {
        const rx = new RegExp(escapeRegExp(loc), "i");
        andClauses.push({ "privacy.showLocation": { $ne: false } });
        andClauses.push({ location: rx });
      }
    }

    // Explicit opt-in collaboration filters.
    const collabFlags = [
      "openToCollab",
      "lookingForTeammates",
      "shortTerm",
      "longTerm",
      "openSource",
    ];
    for (const flag of collabFlags) {
      if (req.query[flag] === "true") {
        andClauses.push({ [`collabPreferences.${flag}`]: true });
      }
    }

    const filter = { $and: andClauses };
    const [total, docs] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select(DISCOVERY_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    return res.status(200).json({
      developers: docs.map(shapeDiscoveryCard),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};
