import { calculateCompatibility } from "../services/matchingService.js";

// Never store scores in MongoDB: user profiles and project specs change over
// time, so scores are always derived on read to avoid stale numbers.
export const MAX_MATCH_CANDIDATES = 200;

export const PROJECT_LIST_FIELDS =
  "name description category requiredSkills technologies difficulty maxTeamSize status owner members createdAt";

export function isUserInProject(userId, project) {
  const uid = String(userId);
  const ownerId = project.owner?._id || project.owner;
  if (ownerId && String(ownerId) === uid) return true;

  return (
    Array.isArray(project.members) &&
    project.members.some((member) => String(member?._id || member) === uid)
  );
}

export function getCompatibilityScore(user, project) {
  if (isUserInProject(user._id, project)) return null;
  return calculateCompatibility(user, project).score;
}

export function getCompatibilityDetail(user, project) {
  if (isUserInProject(user._id, project)) return null;
  return calculateCompatibility(user, project);
}
