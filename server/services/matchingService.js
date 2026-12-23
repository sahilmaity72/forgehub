// Pure matching module: no database access and no req/res objects.
// Weights live in one place so every scorer and test stays in sync.
export const WEIGHTS = {
  skills: 50,
  interests: 20,
  experience: 15,
  availability: 15,
};

export const LEVEL_SCORES = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export const AVAILABILITY_SCORES = {
  available: 1.0,
  limited: 0.5,
  unavailable: 0,
};

/**
 * Trim, lowercase, remove empty strings, and de-duplicate a list of tags.
 * @param {string[]} list
 * @returns {string[]}
 */
export function normalizeTags(list) {
  if (!Array.isArray(list)) return [];

  const seen = new Set();
  const result = [];

  for (const item of list) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim().toLowerCase();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }

  return result;
}

/**
 * Score overlap between user skills and a project's required skills.
 * Rule:
 * - Normalize both lists with normalizeTags().
 * - If project lists no required skills -> ratio = 0.5 (neutral).
 * - Else if user has no skills -> ratio = 0.
 * - Else ratio = matched.length / required.length.
 * - points = round to 1 decimal of (ratio * WEIGHTS.skills).
 * @param {string[]} userSkills
 * @param {string[]} requiredSkills
 * @returns {{ ratio: number, points: number, max: number, matched: string[], missing: string[] }}
 */
function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

export function scoreSkills(userSkills, requiredSkills) {
  const normalizedUser = normalizeTags(userSkills);
  const normalizedRequired = normalizeTags(requiredSkills);

  if (normalizedRequired.length === 0) {
    return {
      ratio: 0.5,
      points: roundOneDecimal(0.5 * WEIGHTS.skills),
      max: WEIGHTS.skills,
      matched: [],
      missing: [],
    };
  }

  if (normalizedUser.length === 0) {
    return {
      ratio: 0,
      points: 0,
      max: WEIGHTS.skills,
      matched: [],
      missing: normalizedRequired,
    };
  }

  const userSet = new Set(normalizedUser);
  const matched = normalizedRequired.filter((skill) => userSet.has(skill));
  const missing = normalizedRequired.filter((skill) => !userSet.has(skill));
  const ratio = matched.length / normalizedRequired.length;

  return {
    ratio,
    points: roundOneDecimal(ratio * WEIGHTS.skills),
    max: WEIGHTS.skills,
    matched,
    missing,
  };
}

/**
 * Score overlap between user interests and project topics [category, ...technologies].
 * Rule:
 * - Normalize user interests and topics with normalizeTags().
 * - If user has no interests -> ratio = 0.
 * - Else matches = count of user interests found in topics; ratio = Math.min(1, matches / 2).
 * - points = round to 1 decimal of (ratio * WEIGHTS.interests).
 * @param {string[]} userInterests
 * @param {string} category
 * @param {string[]} technologies
 * @returns {{ ratio: number, points: number, max: number, matched: string[] }}
 */
export function scoreInterests(userInterests, category, technologies) {
  const normalizedInterests = normalizeTags(userInterests);
  const techList = Array.isArray(technologies) ? technologies : [];
  const topics = normalizeTags([category, ...techList]);

  if (normalizedInterests.length === 0) {
    return {
      ratio: 0,
      points: 0,
      max: WEIGHTS.interests,
      matched: [],
    };
  }

  const topicSet = new Set(topics);
  const matched = normalizedInterests.filter((interest) =>
    topicSet.has(interest)
  );
  const ratio = Math.min(1, matched.length / 2);

  return {
    ratio,
    points: roundOneDecimal(ratio * WEIGHTS.interests),
    max: WEIGHTS.interests,
    matched,
  };
}

/**
 * Score fit between user experienceLevel and project difficulty.
 * Rule:
 * - Map beginner=1, intermediate=2, advanced=3 using LEVEL_SCORES.
 * - gap = userLevelNum - projectDifficultyNum.
 * - gap 0 -> 1.0, +1 -> 0.75, +2 -> 0.5, -1 -> 0.5, -2 -> 0.
 * - points = round to 1 decimal of (ratio * WEIGHTS.experience).
 * @param {string} userLevel
 * @param {string} projectDifficulty
 * @returns {{ ratio: number, points: number, max: number }}
 */
export function scoreExperience(userLevel, projectDifficulty) {
  let ratio = 0;

  if (
    Object.hasOwn(LEVEL_SCORES, userLevel) &&
    Object.hasOwn(LEVEL_SCORES, projectDifficulty)
  ) {
    const gap = LEVEL_SCORES[userLevel] - LEVEL_SCORES[projectDifficulty];
    if (gap === 0) ratio = 1.0;
    else if (gap === 1) ratio = 0.75;
    else if (gap === 2 || gap === -1) ratio = 0.5;
    else ratio = 0;
  }

  return {
    ratio,
    points: roundOneDecimal(ratio * WEIGHTS.experience),
    max: WEIGHTS.experience,
  };
}

/**
 * Score user availability status.
 * Rule:
 * - available -> 1.0, limited -> 0.5, unavailable -> 0 (use AVAILABILITY_SCORES).
 * - points = round to 1 decimal of (ratio * WEIGHTS.availability).
 * @param {string} availability
 * @returns {{ ratio: number, points: number, max: number }}
 */
export function scoreAvailability(availability) {
  const ratio = Object.hasOwn(AVAILABILITY_SCORES, availability)
    ? AVAILABILITY_SCORES[availability]
    : 0;

  return {
    ratio,
    points: roundOneDecimal(ratio * WEIGHTS.availability),
    max: WEIGHTS.availability,
  };
}

/**
 * Compute overall compatibility (0-100 integer) and per-factor breakdown.
 * Rule:
 * - Call all four factor functions above.
 * - Total = Math.round(50*skills.ratio + 20*interests.ratio + 15*experience.ratio + 15*availability.ratio).
 * @param {object} user
 * @param {object} project
 * @returns {{ score: number, breakdown: { skills: object, interests: object, experience: object, availability: object } }}
 */
export function calculateCompatibility(user, project) {
  const skills = scoreSkills(user?.skills, project?.requiredSkills);
  const interests = scoreInterests(
    user?.interests,
    project?.category,
    project?.technologies
  );
  const experience = scoreExperience(
    user?.experienceLevel,
    project?.difficulty
  );
  const availability = scoreAvailability(user?.availability);

  const score = Math.round(
    WEIGHTS.skills * skills.ratio +
      WEIGHTS.interests * interests.ratio +
      WEIGHTS.experience * experience.ratio +
      WEIGHTS.availability * availability.ratio
  );

  return {
    score,
    breakdown: { skills, interests, experience, availability },
  };
}

// ---------------------------------------------------------------------------
// PHASE 3: Configurable, transparent rule-based matching (40/25/15/10/10)
// Kept completely separate from calculateCompatibility() above so existing
// 50/20/15/15 callers and all 17 tests in matching.test.js remain unchanged.
// ---------------------------------------------------------------------------

export const PHASE3_WEIGHTS = {
  skills: 40,
  technologies: 25,
  interests: 15,
  experience: 10,
  collaboration: 10,
};

function resolveWeights(customWeights) {
  const base = { ...PHASE3_WEIGHTS, ...(customWeights || {}) };
  const keys = Object.keys(PHASE3_WEIGHTS);
  const total = keys.reduce((sum, key) => sum + Math.max(0, Number(base[key]) || 0), 0);
  if (total <= 0) return { ...PHASE3_WEIGHTS };
  const normalized = {};
  for (const key of keys) {
    normalized[key] = (Math.max(0, Number(base[key]) || 0) / total) * 100;
  }
  return normalized;
}

function getUserAllSkills(user) {
  const flat = normalizeTags(user?.skills);
  const detailed = Array.isArray(user?.skillDetails)
    ? normalizeTags(user.skillDetails.map((item) => item?.name))
    : [];
  return normalizeTags([...flat, ...detailed]);
}

function scoreTagOverlap(userList, targetList, maxPoints) {
  const normUser = normalizeTags(userList);
  const normTarget = normalizeTags(targetList);

  if (normTarget.length === 0) {
    return {
      ratio: 0.5,
      points: roundOneDecimal(0.5 * maxPoints),
      max: roundOneDecimal(maxPoints),
      matched: [],
      missing: [],
      unspecified: true,
    };
  }

  if (normUser.length === 0) {
    return {
      ratio: 0,
      points: 0,
      max: roundOneDecimal(maxPoints),
      matched: [],
      missing: normTarget,
      unspecified: false,
    };
  }

  const userSet = new Set(normUser);
  const matched = normTarget.filter((tag) => userSet.has(tag));
  const missing = normTarget.filter((tag) => !userSet.has(tag));
  const ratio = matched.length / normTarget.length;

  return {
    ratio,
    points: roundOneDecimal(ratio * maxPoints),
    max: roundOneDecimal(maxPoints),
    matched,
    missing,
    unspecified: false,
  };
}

function scoreInterestAndCategory(user, project, maxPoints) {
  const interests = normalizeTags(user?.interests);
  const prefCats = normalizeTags(user?.preferredCategories);
  const category = typeof project?.category === "string" ? project.category.trim().toLowerCase() : "";
  const tech = normalizeTags(project?.technologies);
  const topics = normalizeTags([category, ...tech]);

  const categoryMatched = Boolean(category && (prefCats.includes(category) || interests.includes(category)));
  const matchedInterests = interests.filter((item) => topics.includes(item));
  const uniqueHits = normalizeTags([
    ...(categoryMatched ? [category] : []),
    ...matchedInterests,
  ]);

  const ratio = uniqueHits.length === 0 ? 0 : Math.min(1, uniqueHits.length / 2);

  return {
    ratio,
    points: roundOneDecimal(ratio * maxPoints),
    max: roundOneDecimal(maxPoints),
    matched: uniqueHits,
    categoryMatched,
  };
}

function scoreCollaborationFit(user, project, maxPoints) {
  const prefs = user?.collabPreferences || {};
  const hasExplicitOptIn = Boolean(
    prefs.openToCollab || prefs.lookingForTeammates
  );

  // Never assume availability solely because an account exists.
  const availability = user?.availability;
  const availScore = Object.hasOwn(AVAILABILITY_SCORES, availability)
    ? AVAILABILITY_SCORES[availability]
    : 0;

  let ratio = 0;
  const signals = [];

  if (prefs.openToCollab) {
    ratio += 0.35;
    signals.push("open to collaboration");
  }
  if (prefs.lookingForTeammates) {
    ratio += 0.15;
    signals.push("looking for teammates");
  }
  if (availScore > 0 && hasExplicitOptIn) {
    ratio += 0.25 * availScore;
    signals.push(`availability: ${availability}`);
  } else if (availability === "unavailable") {
    signals.push("currently marked unavailable");
  }

  const prefRoles = normalizeTags(user?.preferredRoles);
  const openRoles = Array.isArray(project?.openPositions)
    ? normalizeTags(project.openPositions.map((p) => (typeof p === "string" ? p : p?.role)))
    : [];
  const matchedRoles = prefRoles.filter((r) => openRoles.includes(r));
  if (matchedRoles.length > 0) {
    ratio += 0.25;
    signals.push(`preferred role fits open ${matchedRoles.slice(0, 2).join(", ")} slot`);
  } else if (openRoles.length === 0 && prefs.openSource && project?.visibility !== "private") {
    ratio += 0.15;
    signals.push("interested in open-source collaboration");
  }

  ratio = Math.min(1, ratio);

  return {
    ratio,
    points: roundOneDecimal(ratio * maxPoints),
    max: roundOneDecimal(maxPoints),
    matchedRoles,
    signals,
    hasExplicitOptIn,
  };
}

function buildMatchReasons({ skills, technologies, interests, experience, collaboration, project, fillsTeamGaps = [], perspective = "project" }) {
  const reasons = [];

  if (skills.matched.length > 0) {
    const label = skills.matched.slice(0, 3).join(", ");
    reasons.push(
      perspective === "developer"
        ? `Matches required skills: ${label}`
        : `You match required skills: ${label}`
    );
  } else if (skills.unspecified) {
    reasons.push("No specific required skills listed (neutral skill score)");
  }

  if (technologies.matched.length > 0) {
    reasons.push(`Experience with project stack: ${technologies.matched.slice(0, 3).join(", ")}`);
  }

  if (fillsTeamGaps.length > 0) {
    reasons.push(`Covers team skill gap: ${fillsTeamGaps.slice(0, 3).join(", ")}`);
  }

  if (interests.categoryMatched && project?.category) {
    reasons.push(`Matches ${project.category} category interest`);
  } else if (interests.matched.length > 0) {
    reasons.push(`Aligns with interests: ${interests.matched.slice(0, 2).join(", ")}`);
  }

  if (experience.ratio === 1) {
    reasons.push("Experience level directly matches project difficulty");
  } else if (experience.ratio >= 0.75) {
    reasons.push("Experienced above project difficulty level");
  }

  if (collaboration.matchedRoles.length > 0) {
    reasons.push(`Preferred role matches open ${collaboration.matchedRoles[0]} position`);
  } else if (collaboration.hasExplicitOptIn) {
    reasons.push("Explicitly opted into collaboration");
  }

  if (reasons.length === 0) {
    reasons.push("Limited profile overlap so far — adding skills improves matching");
  }

  return reasons;
}

/**
 * Transparent rule-based Project Match scorer (Phase 3: 40/25/15/10/10).
 * Pure function: no DB calls, no external AI, fully configurable weights.
 */
export function calculateProjectMatch(user, project, customWeights = PHASE3_WEIGHTS) {
  const weights = resolveWeights(customWeights);
  const userSkills = getUserAllSkills(user);

  const skills = scoreTagOverlap(userSkills, project?.requiredSkills, weights.skills);
  const technologies = scoreTagOverlap(userSkills, project?.technologies, weights.technologies);
  const interests = scoreInterestAndCategory(user, project, weights.interests);
  const expBase = scoreExperience(user?.experienceLevel, project?.difficulty);
  const experience = {
    ratio: expBase.ratio,
    points: roundOneDecimal(expBase.ratio * weights.experience),
    max: roundOneDecimal(weights.experience),
  };
  const collaboration = scoreCollaborationFit(user, project, weights.collaboration);

  const score = Math.round(
    weights.skills * skills.ratio +
      weights.technologies * technologies.ratio +
      weights.interests * interests.ratio +
      weights.experience * experience.ratio +
      weights.collaboration * collaboration.ratio
  );

  return {
    score: Math.min(100, Math.max(0, score)),
    matchedSkills: skills.matched,
    missingSkills: skills.missing,
    matchedTechnologies: technologies.matched,
    breakdown: { skills, technologies, interests, experience, collaboration },
    reasons: buildMatchReasons({
      skills,
      technologies,
      interests,
      experience,
      collaboration,
      project,
      perspective: "project",
    }),
  };
}

/**
 * Transparent rule-based Developer Match scorer for recommending teammates
 * to join a project, factoring in skill gaps not covered by the current team.
 */
export function calculateDeveloperMatch(
  developer,
  project,
  existingTeamSkills = [],
  customWeights = PHASE3_WEIGHTS
) {
  const weights = resolveWeights(customWeights);
  const devSkills = getUserAllSkills(developer);
  const currentTeamSet = new Set(normalizeTags(existingTeamSkills));

  const skills = scoreTagOverlap(devSkills, project?.requiredSkills, weights.skills);
  const technologies = scoreTagOverlap(devSkills, project?.technologies, weights.technologies);
  const interests = scoreInterestAndCategory(developer, project, weights.interests);
  const expBase = scoreExperience(developer?.experienceLevel, project?.difficulty);
  const experience = {
    ratio: expBase.ratio,
    points: roundOneDecimal(expBase.ratio * weights.experience),
    max: roundOneDecimal(weights.experience),
  };
  const collaboration = scoreCollaborationFit(developer, project, weights.collaboration);

  const fillsTeamGaps = skills.matched.filter((skill) => !currentTeamSet.has(skill));
  const rawScore =
    weights.skills * skills.ratio +
    weights.technologies * technologies.ratio +
    weights.interests * interests.ratio +
    weights.experience * experience.ratio +
    weights.collaboration * collaboration.ratio;

  return {
    score: Math.min(100, Math.max(0, Math.round(rawScore))),
    matchedSkills: skills.matched,
    missingSkills: skills.missing,
    matchedTechnologies: technologies.matched,
    fillsTeamGaps,
    breakdown: { skills, technologies, interests, experience, collaboration },
    reasons: buildMatchReasons({
      skills,
      technologies,
      interests,
      experience,
      collaboration,
      project,
      fillsTeamGaps,
      perspective: "developer",
    }),
  };
}
