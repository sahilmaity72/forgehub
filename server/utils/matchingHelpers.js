import {
  calculateCompatibility,
  calculateProjectMatch,
} from "../services/matchingService.js";

// Never store scores in MongoDB: user profiles and project specs change over
// time, so scores are always derived on read to avoid stale numbers.
export const MAX_MATCH_CANDIDATES = 200;

export const PROJECT_LIST_FIELDS =
  "name slug shortDescription description category requiredSkills technologies difficulty maxTeamSize status openPositions visibility isPublished bookmarkCount viewCount lastActivityAt owner members createdAt";

// Legacy documents created before Phase 3 have no `isPublished` or `visibility`
// fields; `$ne: false` and `$ne: "private"` treat them as published/public while
// strictly hiding anything explicitly marked unpublished or private.
export const PUBLIC_PROJECT_FILTER = {
  isPublished: { $ne: false },
  visibility: { $ne: "private" },
};

export function isProjectPubliclyVisible(project) {
  if (!project) return false;
  return project.isPublished !== false && project.visibility !== "private";
}

export function isUserInProject(userId, project) {
  const uid = String(userId);
  const ownerId = project.owner?._id || project.owner;
  if (ownerId && String(ownerId) === uid) return true;

  return (
    Array.isArray(project.members) &&
    project.members.some((member) => String(member?._id || member) === uid)
  );
}

// Legacy 50/20/15/15 compatibility helpers (kept intact for backward compatibility).
export function getCompatibilityScore(user, project) {
  if (isUserInProject(user._id, project)) return null;
  return calculateCompatibility(user, project).score;
}

export function getCompatibilityDetail(user, project) {
  if (isUserInProject(user._id, project)) return null;
  return calculateCompatibility(user, project);
}

// Phase 3 configurable 40/25/15/10/10 match helpers with plain-English reasons.
export function getProjectMatchDetail(user, project) {
  if (isUserInProject(user._id, project)) return null;
  return calculateProjectMatch(user, project);
}

export function getProjectMatchSummary(user, project) {
  const detail = getProjectMatchDetail(user, project);
  if (!detail) return null;
  return {
    score: detail.score,
    matchedSkills: detail.matchedSkills,
    missingSkills: detail.missingSkills,
    matchedTechnologies: detail.matchedTechnologies,
    reasons: detail.reasons,
  };
}
