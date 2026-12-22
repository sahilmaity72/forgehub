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
