import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  allowedActionsFor,
  canSuspend,
  validateResolution,
} from "../utils/moderationRules.js";
import { validateReportInput } from "../utils/reportValidators.js";
import {
  validateAuditQuery,
  validateContentListQuery,
  validateReasonBody,
  validateReportListQuery,
  validateUserListQuery,
} from "../utils/adminValidators.js";
import { escapeRegExp } from "../utils/escapeRegExp.js";
import {
  toAdminProject,
  toAdminShowcase,
  toAdminUser,
} from "../utils/adminMappers.js";
import { isEnabled, typeToCategory } from "../utils/notificationTypes.js";
import { buildNotification } from "../utils/notificationBuilders.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";

const OID = "507f1f77bcf86cd799439011";
const OID2 = "507f1f77bcf86cd799439012";

describe("moderationRules", () => {
  it("enforces canSuspend permission matrix", () => {
    const admin = { _id: OID, role: "admin", status: "active" };
    assert.equal(canSuspend(admin, admin).ok, false);
    assert.equal(canSuspend(admin, { _id: OID2, role: "admin", status: "active" }).ok, false);
    assert.equal(canSuspend(admin, { _id: OID2, role: "user", status: "suspended" }).ok, false);
    assert.equal(canSuspend(admin, { _id: OID2, role: "user", status: "active" }).ok, true);
  });

  it("maps allowed actions per target type and validates resolution", () => {
    assert.deepEqual(allowedActionsFor("showcase"), ["none", "hide-showcase"]);
    assert.deepEqual(allowedActionsFor("project"), ["none", "delete-project"]);
    assert.deepEqual(allowedActionsFor("user"), ["none", "suspend-user"]);
    assert.deepEqual(allowedActionsFor("unknown"), []);

    assert.deepEqual(
      validateResolution({ targetType: "showcase", action: "none", note: "  ok  ", applyToAll: true }),
      { updates: { resolution: "dismissed", actionTaken: "none", note: "ok", applyToAll: true } }
    );
    assert.equal(
      validateResolution({ targetType: "showcase", action: "hide-showcase" }).updates.resolution,
      "action-taken"
    );
    assert.ok(validateResolution({ targetType: "showcase", action: "suspend-user" }).error);
    assert.ok(validateResolution({ targetType: "user", action: "delete-project" }).error);
    assert.ok(validateResolution({ targetType: "user", action: "none", note: "a".repeat(301) }).error);
  });
});

describe("reportValidators & adminValidators", () => {
  it("allow-lists report fields and checks targetId format", () => {
    const ok = validateReportInput({
      targetType: "showcase",
      targetId: "cool-app-a1b2c3",
      reason: "spam",
      details: "Looks like spam\nline 2",
      reporter: OID,
      status: "resolved",
    });
    assert.equal(ok.error, undefined);
    assert.equal(ok.updates.reporter, undefined);
    assert.equal(ok.updates.status, undefined);
    assert.ok(validateReportInput({ targetType: "showcase", targetId: "../bad", reason: "spam" }).error);
    assert.ok(validateReportInput({ targetType: "user", targetId: "not-an-id", reason: "spam" }).error);
    assert.equal(validateReportInput({ targetType: "project", targetId: OID, reason: "other" }).error, undefined);
    assert.ok(validateReportInput({ targetType: "user", targetId: OID, reason: "spam", details: "bad\u0007" }).error);
  });

  it("ignores hostile non-string query operators and clamps pagination", () => {
    const uq = validateUserListQuery({
      role: { $ne: "user" },
      status: ["active"],
      q: "a",
      sort: "hacked",
      page: "999",
      limit: "999",
    });
    assert.equal(uq.role, undefined);
    assert.equal(uq.status, undefined);
    assert.equal(uq.q, undefined);
    assert.equal(uq.sort, "newest");
    assert.equal(uq.page, 200);
    assert.equal(uq.limit, 25);

    const rq = validateReportListQuery({ status: { $ne: "open" }, targetType: "showcase" });
    assert.equal(rq.status, "open");
    assert.equal(rq.targetType, "showcase");

    const cq = validateContentListQuery({ status: "published", featured: "true" }, "showcase");
    assert.equal(cq.status, "published");
    assert.equal(cq.featured, true);

    const aq = validateAuditQuery({ action: "user.suspend", actor: "bad", before: OID, limit: "99" });
    assert.equal(aq.actor, undefined);
    assert.equal(aq.before, OID);
    assert.equal(aq.limit, 50);

    assert.ok(validateReasonBody({ reason: "hi" }).error);
    assert.ok(validateReasonBody({ reason: "a".repeat(201) }).error);
    assert.equal(validateReasonBody({ reason: "Repeated spam links" }).updates.reason, "Repeated spam links");
  });
});

describe("escapeRegExp & adminMappers", () => {
  it("escapes hostile regex input safely", () => {
    for (const sample of [".*", "(a+)+$", "[", "\\", "a".repeat(100) + "(?"]) {
      const re = new RegExp(`^${escapeRegExp(sample)}`, "i");
      assert.equal(re.test(sample), true);
    }
    assert.equal(new RegExp(`^${escapeRegExp(".*")}`).test("abc"), false);
  });

  it("strips private fields and unsafe URLs from admin mappers", () => {
    const user = toAdminUser({
      _id: OID,
      name: "Asha",
      email: "asha@example.com",
      avatar: "javascript:alert(1)",
      password: "secret-hash",
      notificationPrefs: { chat: false },
    });
    assert.equal(user.avatar, null);
    assert.equal("password" in user, false);
    assert.equal("notificationPrefs" in user, false);

    const sc = toAdminShowcase({
      _id: OID,
      title: "App",
      slug: "app-123456",
      screenshots: [{ url: "https://res.cloudinary.com/x.png", publicId: "secret" }],
    });
    assert.equal("publicId" in sc, false);
    assert.equal(sc.screenshotCount, 1);

    const proj = toAdminProject({ _id: OID, name: "P", members: [OID, OID2], tasks: ["secret"] });
    assert.equal(proj.memberCount, 2);
    assert.equal("tasks" in proj, false);
  });
});

describe("system notifications", () => {
  it("cannot be muted and uses safe plain-text templates", () => {
    assert.equal(typeToCategory("showcase:hidden"), "system");
    assert.equal(typeToCategory("showcase:restored"), "system");
    assert.equal(typeToCategory("report:resolved"), "system");
    assert.equal(isEnabled({ system: false, requests: false, team: false }, "showcase:hidden"), true);
    assert.equal(isEnabled({ system: false }, "report:resolved"), true);

    const hidden = buildNotification("showcase:hidden", {
      projectId: OID,
      showcaseTitle: "Forge",
      reason: "Spam link",
    });
    assert.equal(hidden.title, `Your showcase "Forge" was hidden by moderators`);
    assert.equal(hidden.link, `/projects/${OID}`);

    const resolved = buildNotification("report:resolved", {});
    assert.equal(resolved.body, "We reviewed your report. Thank you for helping keep ForgeHub safe.");
    assert.equal(resolved.link, "/notifications");
    assert.equal(dedupeKeys.reportResolved("r1"), "report:resolved:r1");
  });
});
