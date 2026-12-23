// Pure allow-list validator for user-submitted reports (POST /api/reports).
// Never accepts reporter, status, snapshot, or resolution fields from the body.
import { REPORT_REASONS, REPORT_TARGET_TYPES } from "./constants.js";
import { isValidSlug } from "./slug.js";
import { hasBadControlChars } from "./moderationRules.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function validateReportInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const targetType = typeof body.targetType === "string" ? body.targetType : "";
  if (!REPORT_TARGET_TYPES.includes(targetType)) {
    return { error: "Invalid targetType" };
  }

  const targetId = typeof body.targetId === "string" ? body.targetId.trim() : "";
  if (targetType === "showcase") {
    if (!isValidSlug(targetId)) {
      return { error: "Invalid showcase slug" };
    }
  } else if (!OBJECT_ID_REGEX.test(targetId)) {
    return { error: "Invalid target ID" };
  }

  const reason = typeof body.reason === "string" ? body.reason : "";
  if (!REPORT_REASONS.includes(reason)) {
    return { error: "Invalid report reason" };
  }

  let details = "";
  if (body.details !== undefined && body.details !== null) {
    if (typeof body.details !== "string") {
      return { error: "details must be a string" };
    }
    details = body.details.trim();
    if (details.length > 500) {
      return { error: "details must be at most 500 characters" };
    }
    if (hasBadControlChars(details)) {
      return { error: "details contains invalid characters" };
    }
  }

  return {
    updates: {
      targetType,
      targetId,
      reason,
      details,
    },
  };
}
