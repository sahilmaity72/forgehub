// Live notification smoke test against http://localhost:5000.
// Required env vars (never log or hardcode them):
//   TOKEN_A, TOKEN_B (members of PROJECT_ID), TOKEN_C (non-member), PROJECT_ID
import crypto from "node:crypto";
import { io } from "socket.io-client";
import { EVENTS } from "../sockets/events.js";

const API_URL = process.env.API_URL || "http://localhost:5000/api";
const SOCKET_URL = process.env.SOCKET_URL || "http://localhost:5000";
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

async function apiFetch(path, token, opts = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function connectSocket(token) {
  return new Promise((resolve, reject) => {
    const socket = io(SOCKET_URL, { auth: { token }, reconnection: false });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

let sockA;
let sockB;

try {
  const [meA, meB] = await Promise.all([
    apiFetch("/auth/me", TOKEN_A),
    apiFetch("/auth/me", TOKEN_B),
  ]);
  const idA = meA.data._id;
  const idB = meB.data._id;

  sockB = await connectSocket(TOKEN_B);
  const receivedPromise = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 5000);
    sockB.on(EVENTS.NOTIFICATION_NEW, (n) => {
      if (n.type === "task:assigned") {
        clearTimeout(timer);
        resolve(n);
      }
    });
  });

  // 1. A assigns task to B -> B receives notification:new & REST shows it
  const taskRes = await apiFetch(`/projects/${PROJECT_ID}/tasks`, TOKEN_A, {
    method: "POST",
    body: JSON.stringify({ title: `Notify test ${Date.now()}`, assignee: idB }),
  });
  const liveNotif = await receivedPromise;
  const listB = await apiFetch("/notifications", TOKEN_B);
  const foundInRest = (listB.data.notifications || []).find(
    (n) => n._id === liveNotif?._id
  );
  check("Task assignment triggers socket notification + REST row", taskRes.status === 201 && Boolean(liveNotif) && Boolean(foundInRest));

  // 2. Self-assignment creates nothing
  const beforeCount = (await apiFetch("/notifications/unread-count", TOKEN_A)).data.unreadCount;
  await apiFetch(`/projects/${PROJECT_ID}/tasks`, TOKEN_A, {
    method: "POST",
    body: JSON.stringify({ title: "Self task", assignee: idA }),
  });
  await new Promise((r) => setTimeout(r, 300));
  const afterCount = (await apiFetch("/notifications/unread-count", TOKEN_A)).data.unreadCount;
  check("Self-assignment creates no notification", afterCount === beforeCount);

  // 3. C cannot mark or delete B's notification (404)
  if (liveNotif?._id) {
    const cMark = await apiFetch(`/notifications/${liveNotif._id}/read`, TOKEN_C, { method: "PATCH" });
    const cDel = await apiFetch(`/notifications/${liveNotif._id}`, TOKEN_C, { method: "DELETE" });
    check("C cannot mark or delete B's notification (404)", cMark.status === 404 && cDel.status === 404);

    // 4. B marks read -> unreadCount drops
    const bBefore = (await apiFetch("/notifications/unread-count", TOKEN_B)).data.unreadCount;
    await apiFetch(`/notifications/${liveNotif._id}/read`, TOKEN_B, { method: "PATCH" });
    const bAfter = (await apiFetch("/notifications/unread-count", TOKEN_B)).data.unreadCount;
    check("Unread count decreases when B marks read", bAfter === Math.max(0, bBefore - 1));
  }

  // 5. Muted tasks preference stops new task notifications
  await apiFetch("/users/me/notification-preferences", TOKEN_B, {
    method: "PUT",
    body: JSON.stringify({ tasks: false }),
  });
  const countMutedBefore = (await apiFetch("/notifications/unread-count", TOKEN_B)).data.unreadCount;
  await apiFetch(`/projects/${PROJECT_ID}/tasks`, TOKEN_A, {
    method: "POST",
    body: JSON.stringify({ title: "Muted task", assignee: idB }),
  });
  await new Promise((r) => setTimeout(r, 300));
  const countMutedAfter = (await apiFetch("/notifications/unread-count", TOKEN_B)).data.unreadCount;
  await apiFetch("/users/me/notification-preferences", TOKEN_B, {
    method: "PUT",
    body: JSON.stringify({ tasks: true }),
  });
  check("Muted tasks preference skips new task notification", countMutedAfter === countMutedBefore);

  // 6. Two chat messages from A while B is NOT in chat room -> ONE chat:unread with count 2
  sockA = await connectSocket(TOKEN_A);
  await new Promise((resolve) => sockA.emit(EVENTS.ROOM_JOIN, { projectId: PROJECT_ID }, resolve));
  await apiFetch("/notifications/read-all", TOKEN_B, {
    method: "PATCH",
    body: JSON.stringify({ projectId: PROJECT_ID, types: ["chat:unread"] }),
  });
  for (const msg of ["First msg", "Second msg"]) {
    await new Promise((resolve) =>
      sockA.emit(EVENTS.MESSAGE_SEND, { projectId: PROJECT_ID, text: msg, clientId: crypto.randomUUID() }, resolve)
    );
  }
  await new Promise((r) => setTimeout(r, 500));
  const bChatList = await apiFetch("/notifications?unread=true", TOKEN_B);
  const chatNotifs = (bChatList.data.notifications || []).filter(
    (n) => n.type === "chat:unread" && String(n.project) === String(PROJECT_ID)
  );
  check("Two offline chat messages create ONE chat:unread with count 2", chatNotifs.length === 1 && chatNotifs[0].count === 2);

  // 7. Read-all clears it and next message creates a fresh one
  await apiFetch("/notifications/read-all", TOKEN_B, {
    method: "PATCH",
    body: JSON.stringify({ projectId: PROJECT_ID, types: ["chat:unread"] }),
  });
  await new Promise((resolve) =>
    sockA.emit(EVENTS.MESSAGE_SEND, { projectId: PROJECT_ID, text: "Third msg", clientId: crypto.randomUUID() }, resolve)
  );
  await new Promise((r) => setTimeout(r, 500));
  const bAfterClear = await apiFetch("/notifications?unread=true", TOKEN_B);
  const freshChat = (bAfterClear.data.notifications || []).filter(
    (n) => n.type === "chat:unread" && String(n.project) === String(PROJECT_ID)
  );
  check("Read-all clears chat:unread and next message creates a fresh one", freshChat.length === 1 && freshChat[0].count === 1);
} finally {
  sockA?.close();
  sockB?.close();
  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}
