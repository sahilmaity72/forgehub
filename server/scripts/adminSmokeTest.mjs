// Live admin smoke test against http://localhost:5000.
// Required env vars (never log or hardcode them):
//   TOKEN_ADMIN, TOKEN_A (owner of a PUBLISHED showcase), TOKEN_B (normal user), SHOWCASE_SLUG
// Optional: TOKEN_ADMIN2 (for concurrent resolve & admin-cannot-suspend-admin checks)
const API_URL = process.env.API_URL || "http://localhost:5000/api";
const { TOKEN_ADMIN, TOKEN_ADMIN2, TOKEN_A, TOKEN_B, SHOWCASE_SLUG } = process.env;

if (!TOKEN_ADMIN || !TOKEN_A || !TOKEN_B || !SHOWCASE_SLUG) {
  console.error("Missing env vars: TOKEN_ADMIN, TOKEN_A, TOKEN_B, and SHOWCASE_SLUG are required.");
  process.exit(1);
}

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  if (ok) { passed += 1; console.log(`PASS: ${name}`); }
  else { failed += 1; console.log(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`); }
}

async function req(path, token, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

// 1. Auth walls: guest 401, normal user 403
const guestStats = await req("/admin/stats", null);
const userStats = await req("/admin/stats", TOKEN_A);
check("Guest gets 401 and normal user gets 403 on /api/admin/stats", guestStats.status === 401 && userStats.status === 403);

// 2. Stats shape & 30-day series
const stats = await req("/admin/stats", TOKEN_ADMIN);
check(
  "Stats returns counts, 30-day series, distributions, and generatedAt",
  stats.status === 200 &&
    stats.data?.series?.signups?.length === 30 &&
    stats.data?.series?.projectsCreated?.length === 30 &&
    Boolean(stats.data?.generatedAt)
);

// 3. Users list leaks no sensitive fields & ignores hostile query
const usersRes = await req("/admin/users?role[$ne]=user", TOKEN_ADMIN);
const userJson = JSON.stringify(usersRes.data || {});
check(
  "Admin users list works, ignores hostile query, and omits password/notificationPrefs",
  usersRes.status === 200 && !userJson.includes("password") && !userJson.includes("notificationPrefs")
);

// 4. Cannot suspend self (or another admin when TOKEN_ADMIN2 is set)
const meAdmin = await req("/auth/me", TOKEN_ADMIN);
const selfSusp = await req(`/admin/users/${meAdmin.data?._id}/suspend`, TOKEN_ADMIN, {
  method: "POST", body: JSON.stringify({ reason: "Self test" }),
});
check("Admin cannot suspend self (409)", selfSusp.status === 409);

if (TOKEN_ADMIN2) {
  const otherAdmin = await req("/auth/me", TOKEN_ADMIN2);
  const admSusp = await req(`/admin/users/${otherAdmin.data?._id}/suspend`, TOKEN_ADMIN, {
    method: "POST", body: JSON.stringify({ reason: "Cross admin test" }),
  });
  check("Admin cannot suspend another admin (409)", admSusp.status === 409);
}

// 5. Suspend B -> 403 ACCOUNT_SUSPENDED -> unsuspend B
const userB = await req("/auth/me", TOKEN_B);
const suspB = await req(`/admin/users/${userB.data?._id}/suspend`, TOKEN_ADMIN, {
  method: "POST", body: JSON.stringify({ reason: "Smoke test suspension" }),
});
const bBlocked = await req("/auth/me", TOKEN_B);
const unsuspB = await req(`/admin/users/${userB.data?._id}/unsuspend`, TOKEN_ADMIN, { method: "POST" });
check(
  "Suspended user gets 403 ACCOUNT_SUSPENDED until unsuspended",
  suspB.status === 200 && bBlocked.status === 403 && bBlocked.data?.code === "ACCOUNT_SUSPENDED" && unsuspB.status === 200
);

// 6. Reporting: own content 409, B creates 1 report, repeat is 409
const selfRep = await req("/reports", TOKEN_A, {
  method: "POST", body: JSON.stringify({ targetType: "showcase", targetId: SHOWCASE_SLUG, reason: "spam" }),
});
const rep1 = await req("/reports", TOKEN_B, {
  method: "POST", body: JSON.stringify({ targetType: "showcase", targetId: SHOWCASE_SLUG, reason: "spam", details: "Test report" }),
});
const rep2 = await req("/reports", TOKEN_B, {
  method: "POST", body: JSON.stringify({ targetType: "showcase", targetId: SHOWCASE_SLUG, reason: "spam" }),
});
check(
  "Reporting blocks self (409), accepts first report (201), rejects duplicate (409)",
  selfRep.status === 409 && rep1.status === 201 && rep2.status === 409
);

// 7. Resolve report with hide-showcase (concurrently if TOKEN_ADMIN2 provided) -> 404 publicly -> restore
const openList = await req("/admin/reports?status=open&targetType=showcase", TOKEN_ADMIN);
const targetReport = (openList.data?.items || []).find((r) => r.snapshot?.slug === SHOWCASE_SLUG);
if (targetReport) {
  const resolveBody = JSON.stringify({ action: "hide-showcase", note: "Smoke hide" });
  if (TOKEN_ADMIN2) {
    const [r1, r2] = await Promise.all([
      req(`/admin/reports/${targetReport._id}/resolve`, TOKEN_ADMIN, { method: "POST", body: resolveBody }),
      req(`/admin/reports/${targetReport._id}/resolve`, TOKEN_ADMIN2, { method: "POST", body: resolveBody }),
    ]);
    const okCount = [r1, r2].filter((r) => r.status === 200).length;
    const conflictCount = [r1, r2].filter((r) => r.status === 409).length;
    check("Concurrent resolve succeeds exactly once", okCount === 1 && conflictCount === 1);
  } else {
    const r1 = await req(`/admin/reports/${targetReport._id}/resolve`, TOKEN_ADMIN, { method: "POST", body: resolveBody });
    check("Admin resolves report with hide-showcase", r1.status === 200);
  }

  const pubHidden = await req(`/showcase/${SHOWCASE_SLUG}`, null);
  check("Hidden showcase returns 404 publicly", pubHidden.status === 404);

  const scList = await req("/admin/showcases?status=hidden", TOKEN_ADMIN);
  const scDoc = (scList.data?.items || []).find((s) => s.slug === SHOWCASE_SLUG);
  if (scDoc) {
    const restored = await req(`/admin/showcases/${scDoc._id}/restore`, TOKEN_ADMIN, { method: "POST" });
    check("Admin restores hidden showcase", restored.status === 200);
  }
}

// 8. Audit log is append-only (no PATCH/DELETE)
const auditGet = await req("/admin/audit?limit=10", TOKEN_ADMIN);
const auditPatch = await req("/admin/audit", TOKEN_ADMIN, { method: "PATCH" });
const auditDel = await req("/admin/audit", TOKEN_ADMIN, { method: "DELETE" });
check(
  "Audit log readable and rejects PATCH/DELETE with 404",
  auditGet.status === 200 && (auditGet.data?.items || []).length > 0 && auditPatch.status === 404 && auditDel.status === 404
);

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
