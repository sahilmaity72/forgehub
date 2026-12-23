import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidSlug, makeSlug, slugify } from "../utils/slug.js";
import { detectImageType } from "../utils/imageSignature.js";
import {
  validateReorder,
  validateScreenshotMeta,
  validateShowcaseDraft,
  validateShowcaseListQuery,
} from "../utils/showcaseValidators.js";
import {
  publishChecklist,
  toOwnerView,
  toPublicCard,
  toPublicDetail,
} from "../utils/showcaseMappers.js";
import { buildNotification } from "../utils/notificationBuilders.js";
import { typeToCategory } from "../utils/notificationTypes.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";
import { findDriftedCounts } from "../scripts/repairShowcaseCounts.js";

describe("slug helpers", () => {
  it("slugifies accents, emoji, empty, long, and hostile inputs", () => {
    assert.equal(slugify("Café App 🚀!"), "cafe-app");
    assert.equal(slugify("🚀🎉"), "project");
    assert.equal(slugify(""), "project");
    assert.equal(slugify("../../etc/passwd"), "etc-passwd");
    assert.ok(slugify("a".repeat(80)).length <= 40);
    assert.equal(makeSlug("ForgeHub", () => "a1b2c3"), "forgehub-a1b2c3");
    assert.equal(isValidSlug("forgehub-a1b2c3"), true);
    assert.equal(isValidSlug("../../bad"), false);
  });
});

describe("detectImageType", () => {
  it("detects jpeg, png, webp and rejects spoofed/short/empty inputs", () => {
    assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpeg");
    assert.equal(
      detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
      "png"
    );
    const webp = Buffer.concat([
      Buffer.from("RIFF"),
      Buffer.from([0, 0, 0, 0]),
      Buffer.from("WEBP"),
    ]);
    assert.equal(detectImageType(webp), "webp");
    assert.equal(detectImageType(Buffer.from("not an image")), null);
    assert.equal(detectImageType(Buffer.from([0xff, 0xd8])), null);
    assert.equal(detectImageType(Buffer.alloc(0)), null);
    assert.equal(detectImageType(null), null);
  });
});

describe("showcaseValidators", () => {
  it("allow-lists draft fields and rejects bad URLs, control chars, >15 tech items", () => {
    const valid = validateShowcaseDraft({
      title: "ForgeHub Showcase",
      tagline: "A great team formation app for devs",
      description: "D".repeat(60),
      techStack: ["React", "react", "Node"],
      liveLink: "https://forgehub.example.com",
      status: "published",
      slug: "hacked",
      likeCount: 9999,
      featured: true,
    });
    assert.equal(valid.error, undefined);
    assert.deepEqual(valid.updates.techStack, ["react", "node"]);
    assert.equal(valid.updates.status, undefined);
    assert.equal(valid.updates.slug, undefined);
    assert.equal(valid.updates.likeCount, undefined);

    assert.ok(validateShowcaseDraft({ liveLink: "javascript:alert(1)" }, { isPartial: true }).error);
    assert.ok(validateShowcaseDraft({ liveLink: "https://user:pass@x.com" }, { isPartial: true }).error);
    assert.ok(validateShowcaseDraft({ description: "a".repeat(60) + "\u0007" }, { isPartial: true }).error);
    assert.equal(validateShowcaseDraft({ techStack: Array.from({ length: 15 }, (_, i) => `t${i}`) }, { isPartial: true }).error, undefined);
    assert.ok(validateShowcaseDraft({ techStack: Array.from({ length: 16 }, (_, i) => `t${i}`) }, { isPartial: true }).error);
  });

  it("validates screenshot meta, reorder, and query whitelist", () => {
    assert.equal(validateScreenshotMeta({ alt: "Home", caption: "Main" }).error, undefined);
    assert.deepEqual(validateReorder({ order: ["2", "1"] }, ["1", "2"]), { updates: { order: ["2", "1"] } });
    assert.ok(validateReorder({ order: ["1", "1"] }, ["1", "2"]).error);
    assert.ok(validateReorder({ order: ["1", "3"] }, ["1", "2"]).error);

    const q = validateShowcaseListQuery({
      category: { $ne: "web" },
      page: "999999",
      limit: "999",
      sort: "popular",
      tech: "react,node,a,b,c,d",
    });
    assert.equal(q.category, undefined);
    assert.equal(q.page, 100);
    assert.equal(q.limit, 24);
    assert.equal(q.sort, "popular");
    assert.equal(q.tech.length, 5);
  });
});

describe("mappers, checklist, milestone notification & repair helper", () => {
  it("drops hostile URLs, private fields, and hidden members", () => {
    const card = toPublicCard(
      {
        slug: "demo-123456",
        title: "Demo",
        tagline: "Tagline here",
        category: "web",
        techStack: ["react"],
        screenshots: [{ url: "javascript:alert(1)", alt: "Bad" }],
        likeCount: 5,
        project: "secret-project-id",
        hiddenReason: "mod-only",
      },
      { name: "Asha", email: "asha@secret.com", avatar: "http://insecure.com/a.png" }
    );
    assert.equal(card.cover, null);
    assert.equal(card.owner.avatar, null);
    assert.equal("email" in card.owner, false);
    assert.equal("project" in card, false);

    const detail = toPublicDetail(
      {
        slug: "demo-123456",
        title: "Demo",
        tagline: "Tagline here",
        description: "Desc",
        liveLink: "javascript:alert(1)",
        screenshots: [{ _id: "s1", url: "https://res.cloudinary.com/a.png", publicId: "secret-pid" }],
      },
      {
        githubRepo: "https://evil.com/owner/repo",
        memberRoles: [
          { user: "u1", role: "frontend", hideFromShowcase: false },
          { user: "u2", role: "backend", hideFromShowcase: true },
        ],
      },
      [
        { _id: "u1", name: "Visible", avatar: "https://res.cloudinary.com/u1.png" },
        { _id: "u2", name: "Hidden", avatar: "" },
      ],
      { name: "Visible", avatar: "" }
    );
    assert.equal(detail.liveLink, null);
    assert.equal(detail.githubRepo, null);
    assert.equal(detail.members.length, 1);
    assert.equal(detail.members[0].name, "Visible");
    assert.equal("publicId" in detail.screenshots[0], false);
  });

  it("computes publishChecklist, milestone notification, and drifted counts", () => {
    assert.equal(publishChecklist({}, { status: "recruiting" }).ready, false);
    assert.equal(
      publishChecklist(
        { title: "App", tagline: "Long enough tagline", description: "D".repeat(55), screenshots: [{}] },
        { status: "completed" }
      ).ready,
      true
    );

    assert.equal(typeToCategory("showcase:milestone"), "team");
    assert.equal(dedupeKeys.milestone("s1", 10), "milestone:s1:10");
    assert.equal(
      buildNotification("showcase:milestone", { projectName: "Forge", slug: "forge-123456", count: 10 }).link,
      "/showcase/forge-123456"
    );

    const drifted = findDriftedCounts(
      [{ _id: "s1", likeCount: 5 }, { _id: "s2", likeCount: 2 }],
      [{ _id: "s1", count: 3 }, { _id: "s2", count: 2 }]
    );
    assert.deepEqual(drifted, [{ _id: "s1", from: 5, to: 3 }]);

    const ownerHidden = toOwnerView(
      {
        slug: "forge-123456",
        status: "hidden",
        title: "Forge",
        hiddenReason: "Spam link",
        hiddenBy: "admin-secret-id",
        hiddenAt: new Date(),
      },
      { status: "completed" }
    );
    assert.equal(ownerHidden.moderationHidden, true);
    assert.equal(ownerHidden.hiddenReason, "Spam link");
    assert.equal("hiddenBy" in ownerHidden, false);
    assert.equal("hiddenAt" in ownerHidden, false);
  });
});
