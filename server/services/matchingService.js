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
export function scoreSkills(userSkills, requiredSkills) {
  // TODO (me): implement
  void userSkills;
  void requiredSkills;
  return {
    ratio: 0,
    points: 0,
    max: WEIGHTS.skills,
    matched: [],
    missing: [],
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
  // TODO (me): implement
  void userInterests;
  void category;
  void technologies;
  return {
    ratio: 0,
    points: 0,
    max: WEIGHTS.interests,
    matched: [],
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
  // TODO (me): implement
  void userLevel;
  void projectDifficulty;
  return {
    ratio: 0,
    points: 0,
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
  // TODO (me): implement
  void availability;
  return {
    ratio: 0,
    points: 0,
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
  // TODO (me): implement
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

  return {
    score: 0,
    breakdown: { skills, interests, experience, availability },
  };
}
