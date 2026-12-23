import { describe, expect, it } from "vitest";
import { safeExternalUrl, thumbnailUrl } from "../utils/imageUrl";
import { getDueMeta, toDateInputValue } from "../utils/taskUtils";
import { isSafeInternalLink } from "../utils/notificationUtils";
import {
  getLanguageBarClass,
  parseGithubRepoClient,
  safeGithubUrl,
} from "../utils/githubUtils";

describe("imageUrl helpers", () => {
  it("transforms only official Cloudinary HTTPS upload URLs", () => {
    const out = thumbnailUrl(
      "https://res.cloudinary.com/demo/image/upload/v1/sample.png",
      640
    );
    expect(out).toContain("/image/upload/c_limit,w_640,q_auto,f_auto/");

    const other = thumbnailUrl("https://cdn.example.com/a.png", 640);
    expect(other).toBe("https://cdn.example.com/a.png");

    expect(thumbnailUrl("javascript:alert(1)")).toBeNull();
    expect(thumbnailUrl("")).toBeNull();
  });

  it("validates external links safely", () => {
    expect(safeExternalUrl("https://example.com")).toBe("https://example.com/");
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("https://user:pass@example.com")).toBeNull();
    expect(safeExternalUrl("https://evil.com/a/b", { githubOnly: true })).toBeNull();
    expect(safeExternalUrl("https://github.com/a/b", { githubOnly: true })).toBe(
      "https://github.com/a/b"
    );
  });
});

describe("UTC task due-date helpers", () => {
  it("formats UTC midnight dates without shifting by timezone", () => {
    expect(toDateInputValue("2026-12-25T00:00:00.000Z")).toBe("2026-12-25");
    expect(toDateInputValue("bad-date")).toBe("");
    const meta = getDueMeta("2026-12-25T00:00:00.000Z", "completed");
    expect(meta.label).toContain("25");
    expect(meta.tone).toBe("muted");
  });
});

describe("internal link safety", () => {
  it("accepts internal app paths and blocks external/control links", () => {
    expect(isSafeInternalLink("/projects/123/workspace?tab=tasks")).toBe(true);
    expect(isSafeInternalLink("//evil.com")).toBe(false);
    expect(isSafeInternalLink("https://evil.com")).toBe(false);
    expect(isSafeInternalLink("/bad\\path")).toBe(false);
    expect(isSafeInternalLink("/bad\npath")).toBe(false);
  });
});

describe("githubUtils helpers", () => {
  it("maps known languages to theme classes and validates repo URLs", () => {
    expect(getLanguageBarClass("JavaScript")).toBe("bg-velvet-lavender");
    expect(getLanguageBarClass("UnknownLang")).toBe("bg-velvet-faint/60");
    expect(safeGithubUrl("https://github.com/foo/bar")).toBe("https://github.com/foo/bar");
    expect(safeGithubUrl("http://github.com/foo/bar")).toBeNull();
    expect(parseGithubRepoClient("owner/repo").fullName).toBe("owner/repo");
    expect(parseGithubRepoClient("https://evil.com/owner/repo").error).toBeTruthy();
  });
});
