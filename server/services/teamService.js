import Project from "../models/Project.js";

// teamService is the SINGLE place allowed to modify `members` and `memberRoles`
// on Project so both arrays always stay in sync (same set of user IDs).

/**
 * Atomically add a user to a project's team with a role.
 *
 * WHY one atomic findOneAndUpdate instead of "read, check length, then save"?
 * If two accept requests arrive at the exact same millisecond when 1 slot is
 * left, a read-check-save approach lets BOTH requests read memberCount=4 (<5),
 * pass the check, and both push -> overfilling the team to 6/5 (race condition).
 * MongoDB executes a single conditional findOneAndUpdate atomically, so only
 * ONE request matches `$size < maxTeamSize` and the second gets `null`.
 */
export async function claimSlot(projectId, userId, role = "other") {
  return Project.findOneAndUpdate(
    {
      _id: projectId,
      status: "recruiting",
      members: { $ne: userId },
      $expr: { $lt: [{ $size: "$members" }, "$maxTeamSize"] },
    },
    {
      $push: {
        members: userId,
        memberRoles: { user: userId, role, joinedAt: new Date() },
      },
      $set: { lastActivityAt: new Date() },
    },
    { returnDocument: "after" }
  );
}

/**
 * Atomically remove a user from both `members` and `memberRoles`.
 */
export async function releaseSlot(projectId, userId) {
  return Project.findByIdAndUpdate(
    projectId,
    {
      $pull: {
        members: userId,
        memberRoles: { user: userId },
      },
      $set: { lastActivityAt: new Date() },
    },
    { returnDocument: "after" }
  );
}

/**
 * Update a single team member's role using MongoDB's positional `$` operator.
 */
export async function changeRole(projectId, userId, role) {
  return Project.findOneAndUpdate(
    { _id: projectId, "memberRoles.user": userId },
    { $set: { "memberRoles.$.role": role, lastActivityAt: new Date() } },
    { returnDocument: "after" }
  );
}

/**
 * Toggle whether a team member appears on the project's public showcase page.
 * Kept in teamService so only one module modifies memberRoles entries.
 */
export async function setShowcaseVisibility(projectId, userId, hidden) {
  return Project.findOneAndUpdate(
    { _id: projectId, "memberRoles.user": userId },
    { $set: { "memberRoles.$.hideFromShowcase": Boolean(hidden) } },
    { returnDocument: "after" }
  );
}
