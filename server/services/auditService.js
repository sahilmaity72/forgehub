import AuditLogModel from "../models/AuditLog.js";

/*
 * TRADE-OFF: "act then log" vs "log then act"
 * We perform the database moderation action FIRST, then record the AuditLog entry.
 * If audit logging fails, the action is NOT undone (so we don't roll back a critical
 * suspension or hide during a log outage), and we emit one loud ERROR line with ONLY
 * the action name (never meta, reasons, emails, or tokens).
 * "Log then act" guarantees a trace even before an action finishes, but risks logging
 * entries for actions that subsequently failed — creating noisy false records.
 */
export function createAuditService({
  AuditLog = AuditLogModel,
  logger = console,
} = {}) {
  async function record({
    actorId = null,
    action,
    targetType = "",
    targetId = null,
    summary,
    meta = {},
    ip = "",
  }) {
    try {
      await AuditLog.create({
        actor: actorId,
        action,
        targetType,
        targetId,
        summary: String(summary || "").slice(0, 200),
        meta: meta && typeof meta === "object" ? meta : {},
        ip: typeof ip === "string" ? ip.slice(0, 64) : "",
      });
      return { ok: true };
    } catch {
      // Log only the action name — never meta, tokens, or sensitive payloads.
      logger.error(`AUDIT_WRITE_FAILED action=${String(action || "unknown")}`);
      return { ok: false };
    }
  }

  return { record };
}

export const auditService = createAuditService();
export const recordAudit = auditService.record;
