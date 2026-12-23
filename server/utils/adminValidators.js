// Pure whitelist query/body validators for admin endpoints.
// Every non-string or unknown value (e.g. ?role[$ne]=user) is safely ignored.
import {
  AUDIT_ACTIONS,
  PROJECT_STATUSES,
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  SHOWCASE_STATUSES,
  USER_STATUSES,
} from "./constants.js";
import { hasBadControlChars } from "./moderationRules.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const USER_ROLES = ["user", "admin"];
const USER_SORTS = ["newest", "oldest", "active"];

function pickString(val) {
  return typeof val === "string" ? val.trim() : "";
}

function clampPageLimit(query, { defaultLimit = 20, maxLimit = 25, maxPage = 200 } = {}) {
  const rawPage = Number.parseInt(pickString(query.page), 10);
  const rawLimit = Number.parseInt(pickString(query.limit), 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(maxPage, rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(maxLimit, rawLimit) : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
}

export function validateUserListQuery(query = {}) {
  const qRaw = pickString(query.q);
  const q = qRaw.length >= 2 ? qRaw.slice(0, 60) : undefined;
  const roleVal = pickString(query.role);
  const role = USER_ROLES.includes(roleVal) ? roleVal : undefined;
  const statusVal = pickString(query.status);
  const status = USER_STATUSES.includes(statusVal) ? statusVal : undefined;
  const sortVal = pickString(query.sort);
  const sort = USER_SORTS.includes(sortVal) ? sortVal : "newest";
  const { page, limit, skip } = clampPageLimit(query, {
    defaultLimit: 20,
    maxLimit: 25,
    maxPage: 200,
  });

  return { q, role, status, sort, page, limit, skip };
}

export function validateReportListQuery(query = {}) {
  const statusVal = pickString(query.status);
  const status = REPORT_STATUSES.includes(statusVal) ? statusVal : "open";
  const targetVal = pickString(query.targetType);
  const targetType = REPORT_TARGET_TYPES.includes(targetVal) ? targetVal : undefined;
  const reasonVal = pickString(query.reason);
  const reason = REPORT_REASONS.includes(reasonVal) ? reasonVal : undefined;
  const { page, limit, skip } = clampPageLimit(query, {
    defaultLimit: 20,
    maxLimit: 25,
    maxPage: 200,
  });

  return { status, targetType, reason, page, limit, skip };
}

export function validateContentListQuery(query = {}, kind = "showcase") {
  const allowedStatuses = kind === "project" ? PROJECT_STATUSES : SHOWCASE_STATUSES;
  const qRaw = pickString(query.q);
  const q = qRaw.length >= 2 ? qRaw.slice(0, 60) : undefined;
  const statusVal = pickString(query.status);
  const status = allowedStatuses.includes(statusVal) ? statusVal : undefined;
  const featured = pickString(query.featured) === "true" ? true : undefined;
  const { page, limit, skip } = clampPageLimit(query, {
    defaultLimit: 20,
    maxLimit: 25,
    maxPage: 200,
  });

  return { q, status, featured, page, limit, skip };
}

export function validateAuditQuery(query = {}) {
  const actionVal = pickString(query.action);
  const action = AUDIT_ACTIONS.includes(actionVal) ? actionVal : undefined;
  const actorVal = pickString(query.actor);
  const actor = OBJECT_ID_REGEX.test(actorVal) ? actorVal : undefined;
  const beforeVal = pickString(query.before);
  const before = OBJECT_ID_REGEX.test(beforeVal) ? beforeVal : undefined;
  const rawLimit = Number.parseInt(pickString(query.limit), 10);
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, rawLimit) : 25;

  return { action, actor, before, limit };
}

export function validateReasonBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Reason is required" };
  }
  if (typeof body.reason !== "string") {
    return { error: "Reason must be a string" };
  }
  const reason = body.reason.trim();
  if (reason.length < 3 || reason.length > 200) {
    return { error: "Reason must be between 3 and 200 characters" };
  }
  if (hasBadControlChars(reason)) {
    return { error: "Reason contains invalid characters" };
  }
  return { updates: { reason } };
}
