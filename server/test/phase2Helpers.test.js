import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createExpiringToken,
  hashToken,
  isTokenExpired,
} from "../utils/tokenUtils.js";
import {
  normalizeEmail,
  normalizeUsername,
  validateNewPassword,
  validatePinnedRepos,
  validateSafeHttpUrl,
  validateSkillDetails,
} from "../utils/accountValidators.js";
import { validateProfileUpdate } from "../utils/validators.js";
import { computeProfileCompleteness } from "../utils/profileCompleteness.js";
import { createEmailService } from "../services/emailService.js";

describe("tokenUtils & emailService", () => {
  it("hashes tokens deterministically and checks expiry", () => {
    const t = createExpiringToken({ ttlMs: 1000, now: () => 5000 });
    assert.ok(t.token.length >= 32);
    assert.equal(hashToken(t.token), t.tokenHash);
    assert.notEqual(t.token, t.tokenHash);
    assert.equal(isTokenExpired(t.expiresAt, () => 5500), false);
    assert.equal(isTokenExpired(t.expiresAt, () => 6000), true);
    assert.equal(isTokenExpired(null), true);
  });

  it("formats verification and reset emails via pluggable transport", async () => {
    const sent = [];
    const email = createEmailService({
      transport: async (msg) => { sent.push(msg); return { delivered: true }; },
      appOrigin: () => "http://localhost:5173",
    });
    await email.sendVerificationEmail({ to: "a@b.co", name: "Asha", token: "tok123" });
    await email.sendPasswordResetEmail({ to: "a@b.co", name: "Asha", token: "rst456" });
    assert.equal(sent.length, 2);
    assert.ok(sent[0].text.includes("/verify-email?token=tok123"));
    assert.ok(sent[1].text.includes("/reset-password?token=rst456"));
  });
});

describe("accountValidators & enhanced profile validation", () => {
  it("validates usernames, emails, passwords, URLs, pinnedRepos, and skillDetails", () => {
    assert.equal(normalizeUsername("Asha_Dev").value, "asha_dev");
    assert.ok(normalizeUsername("-bad").error);
    assert.ok(normalizeUsername("ab").error);
    assert.equal(normalizeEmail(" Test@Mail.com ").value, "test@mail.com");
    assert.ok(validateNewPassword("short").error);
    assert.equal(validateNewPassword("StrongPass1").value, "StrongPass1");

    assert.equal(validateSafeHttpUrl("https://me.dev", "portfolioUrl").value, "https://me.dev");
    assert.ok(validateSafeHttpUrl("javascript:alert(1)", "portfolioUrl").error);
    assert.ok(validateSafeHttpUrl("https://evil.com/in/me", "linkedinUrl", { requiredHost: "linkedin.com" }).error);
    assert.equal(validateSafeHttpUrl("https://www.linkedin.com/in/me", "linkedinUrl", { requiredHost: "linkedin.com" }).error, undefined);

    assert.deepEqual(validatePinnedRepos(["foo/bar", "FOO/bar"]).value, ["foo/bar"]);
    assert.ok(validatePinnedRepos(["a/b", "c/d", "e/f", "g/h", "i/j"]).error);
    assert.ok(validatePinnedRepos(["../evil"]).error);

    const skills = validateSkillDetails([
      { name: "React", category: "frontend", level: "advanced", years: 2.5 },
      { name: "react", category: "frontend", level: "beginner" }, // deduped
    ]);
    assert.equal(skills.value.length, 1);
    assert.equal(skills.value[0].name, "react");
    assert.equal(skills.value[0].years, 2.5);
  });

  it("syncs skills[] from skillDetails[] and computes completeness", () => {
    const res = validateProfileUpdate({
      headline: "Full-stack builder",
      leetcodeUsername: "asha_lc",
      skillDetails: [{ name: "Node", category: "backend", level: "intermediate" }],
      privacy: { showLocation: false },
      role: "admin",
      tokenVersion: 99,
    });
    assert.equal(res.error, undefined);
    assert.deepEqual(res.updates.skills, ["node"]);
    assert.equal(res.updates["privacy.showLocation"], false);
    assert.equal(res.updates.role, undefined);
    assert.equal(res.updates.tokenVersion, undefined);

    const comp = computeProfileCompleteness({
      name: "Asha",
      username: "asha",
      skills: ["node"],
      headline: "Hi",
    });
    assert.equal(comp.percent, 50);
    assert.equal(comp.missing.length, 4);
    assert.ok(comp.missing.every((m) => m.href.startsWith("/profile/edit#")));
  });
});
