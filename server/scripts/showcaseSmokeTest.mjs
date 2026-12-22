// Live showcase smoke test against http://localhost:5000.
// Required env vars (never log or hardcode them):
//   TOKEN_A (owner), TOKEN_B (team member), TOKEN_C (non-member), PROJECT_ID
const API_URL = process.env.API_URL || "http://localhost:5000/api";
const { TOKEN_A, TOKEN_B, TOKEN_C, PROJECT_ID } = process.env;

if (!TOKEN_A || !TOKEN_B || !TOKEN_C || !PROJECT_ID) {
  console.error("Missing env vars: TOKEN_A, TOKEN_B, TOKEN_C, and PROJECT_ID are required.");
  process.exit(1);
}

let passed = 0;
let failed = 0;

function check(name, ok, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`PASS: ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function req(path, token, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body && !(opts.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

// 1. Public list works with no token and leaks no private fields
const pubList = await req("/showcase", null);
const firstItem = pubList.data?.items?.[0];
check(
  "Public list works without token and leaks no private fields",
  pubList.status === 200 &&
    Array.isArray(pubList.data.items) &&
    (!firstItem || !("email" in (firstItem.owner || {})) && !("project" in firstItem))
);

// 2. Hostile query ignored & limit clamped
const hostileList = await req("/showcase?category[$ne]=web&limit=9999", null);
check(
  "Hostile query ignored and limit clamped to 24",
  hostileList.status === 200 && hostileList.data.limit === 24
);

// 3. Create/save draft and confirm draft slug is 404 publicly
const draftRes = await req(`/projects/${PROJECT_ID}/showcase`, TOKEN_A, {
  method: "PUT",
  body: JSON.stringify({
    title: "Smoke Showcase Build",
    tagline: "A clean developer showcase tested end to end",
    description:
      "This is a detailed smoke test description that easily passes the fifty character minimum requirement for publishing.",
    techStack: ["react", "node", "mongodb"],
  }),
});
const slug = draftRes.data?.slug;
check("Owner creates/updates draft showcase", draftRes.status === 200 && Boolean(slug));

if (slug) {
  const draftPub = await req(`/showcase/${slug}`, null);
  check("Draft slug returns 404 publicly", draftPub.status === 404);

  // 4. Publish fails with 409 while incomplete (no screenshot or not completed)
  const badPub = await req(`/projects/${PROJECT_ID}/showcase/publish`, TOKEN_A, {
    method: "POST",
  });
  check("Incomplete showcase fails publish with 409", badPub.status === 409);

  // 5. Public detail works if already published (otherwise note screenshot/completed prerequisite)
  if (draftRes.data?.status === "published") {
    const pubDetail = await req(`/showcase/${slug}`, null);
    check("Published showcase detail works without token", pubDetail.status === 200);

    // 6. Member B gets 409 trying to like own project
    const bLike = await req(`/showcase/${slug}/like`, TOKEN_B, { method: "PUT" });
    check("Team member B gets 409 trying to like own project", bLike.status === 409);

    // 7. Non-member C likes twice -> counts once; unlikes twice -> decrements once
    const l1 = await req(`/showcase/${slug}/like`, TOKEN_C, { method: "PUT" });
    const l2 = await req(`/showcase/${slug}/like`, TOKEN_C, { method: "PUT" });
    check("Liking twice is idempotent", l1.status === 200 && l2.data.likeCount === l1.data.likeCount);

    const u1 = await req(`/showcase/${slug}/like`, TOKEN_C, { method: "DELETE" });
    const u2 = await req(`/showcase/${slug}/like`, TOKEN_C, { method: "DELETE" });
    check("Unliking twice is idempotent", u1.status === 200 && u2.data.likeCount === u1.data.likeCount);

    // 8. Bookmarks are private
    await req(`/showcase/${slug}/bookmark`, TOKEN_B, { method: "PUT" });
    const cBookmarks = await req("/showcase/bookmarks/mine", TOKEN_C);
    const leaked = (cBookmarks.data.items || []).some((i) => i.slug === slug);
    check("Bookmarks are private per user", !leaked);
    await req(`/showcase/${slug}/bookmark`, TOKEN_B, { method: "DELETE" });
  } else {
    console.log("INFO: Upload a screenshot and mark project completed to test published-only checks.");
  }
}

// 9. Public rate limit triggers 429 on burst of 100 requests
const burst = await Promise.all(
  Array.from({ length: 100 }, () => req("/showcase/featured", null))
);
const hit429 = burst.some((r) => r.status === 429);
check("Burst of 100 public requests triggers 429", hit429);

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
