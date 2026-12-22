import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  countPrimaryLanguages,
  mapRepo,
  mapUser,
  parseGithubRepo,
  parseGithubUsername,
  summarizeLanguages,
} from "../utils/githubParsers.js";

describe("parseGithubUsername", () => {
  it("accepts valid usernames and trims whitespace", () => {
    assert.deepEqual(parseGithubUsername("  octocat  "), { value: "octocat" });
    assert.deepEqual(parseGithubUsername("a"), { value: "a" });
    assert.deepEqual(parseGithubUsername("my-dev-123"), { value: "my-dev-123" });
  });

  it("rejects invalid usernames", () => {
    for (const bad of ["", "   ", "-lead", "trail-", "a--b", "a b", "a".repeat(40), 123]) {
      assert.ok(parseGithubUsername(bad).error, `expected error for ${String(bad)}`);
    }
  });
});

describe("parseGithubRepo", () => {
  it("accepts valid shorthand and GitHub URLs", () => {
    const expected = {
      owner: "octocat",
      repo: "Hello-World",
      fullName: "octocat/Hello-World",
      url: "https://github.com/octocat/Hello-World",
    };
    assert.deepEqual(parseGithubRepo("octocat/Hello-World"), expected);
    assert.deepEqual(parseGithubRepo("https://github.com/octocat/Hello-World"), expected);
    assert.deepEqual(parseGithubRepo("https://www.github.com/octocat/Hello-World.git"), expected);
    assert.deepEqual(parseGithubRepo("https://github.com/octocat/Hello-World/"), expected);
    assert.deepEqual(parseGithubRepo("https://github.com/octocat/Hello-World/tree/main"), expected);
    assert.deepEqual(parseGithubRepo("https://github.com/octocat/Hello-World/issues"), expected);
  });

  it("rejects hostile or malformed repo inputs", () => {
    const badInputs = [
      "javascript:alert(1)",
      "http://github.com/a/b",
      "ftp://github.com/a/b",
      "https://evil.com/github.com/a/b",
      "https://github.com/a/b/../../c",
      "https://github.com/a/b?tab=readme",
      "a/b/c",
      "",
      "owner/",
      "/repo",
      "owner/my repo",
      "owner/.",
      "owner/..",
      `owner/${"a".repeat(101)}`,
    ];
    for (const bad of badInputs) {
      assert.ok(parseGithubRepo(bad).error, `expected error for "${bad}"`);
    }
  });
});

describe("language math", () => {
  it("summarizes bytes sorted descending with 1-decimal percentages", () => {
    assert.deepEqual(summarizeLanguages({ CSS: 1000, JavaScript: 5000 }), [
      { name: "JavaScript", bytes: 5000, percent: 83.3 },
      { name: "CSS", bytes: 1000, percent: 16.7 },
    ]);
  });

  it("handles empty, single language, and zero-byte inputs safely", () => {
    assert.deepEqual(summarizeLanguages({}), []);
    assert.deepEqual(summarizeLanguages(null), []);
    assert.deepEqual(summarizeLanguages({ Rust: 0 }), []);
    assert.deepEqual(summarizeLanguages({ Go: 42 }), [
      { name: "Go", bytes: 42, percent: 100 },
    ]);
  });

  it("counts primary languages across repos and ignores null", () => {
    const res = countPrimaryLanguages([
      { language: "JavaScript" },
      { language: "JavaScript" },
      { language: "Python" },
      { language: null },
    ]);
    assert.deepEqual(res, [
      { name: "JavaScript", repos: 2, percent: 66.7 },
      { name: "Python", repos: 1, percent: 33.3 },
    ]);
  });
});

describe("whitelist mappers", () => {
  it("mapUser drops extra fields and hostile URLs", () => {
    const mapped = mapUser({
      login: "octocat",
      avatar_url: "https://evil.com/fake.png",
      html_url: "javascript:alert(1)",
      followers: "12",
      secret_internal_field: "drop-me",
    });
    assert.equal(mapped.login, "octocat");
    assert.equal(mapped.avatarUrl, null);
    assert.equal(mapped.htmlUrl, null);
    assert.equal(mapped.followers, 12);
    assert.equal(mapped.publicRepos, 0);
    assert.equal("secret_internal_field" in mapped, false);
  });

  it("mapRepo coerces types, keeps safe URLs, and drops extra fields", () => {
    const mapped = mapRepo({
      id: "99",
      name: "forge",
      full_name: "octocat/forge",
      html_url: "https://github.com/octocat/forge",
      stargazers_count: 15,
      forks_count: 3,
      open_issues_count: 1,
      topics: ["mern", 42, "  node  "],
      license: { spdx_id: "MIT" },
      private_meta: "nope",
    });
    assert.equal(mapped.id, 99);
    assert.equal(mapped.htmlUrl, "https://github.com/octocat/forge");
    assert.deepEqual(mapped.topics, ["mern", "node"]);
    assert.equal(mapped.license, "MIT");
    assert.equal("private_meta" in mapped, false);
  });
});
