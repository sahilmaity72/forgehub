// Live Socket.IO smoke test for Phase 8 (run against http://localhost:5000).
// Required env vars (never log or hardcode them):
//   TOKEN_A, TOKEN_B (two members of PROJECT_ID), TOKEN_C (non-member), PROJECT_ID
import crypto from "node:crypto";
import { io } from "socket.io-client";
import { EVENTS } from "../sockets/events.js";

const SERVER_URL = process.env.SOCKET_URL || "http://localhost:5000";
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

function connectClient(token) {
  return new Promise((resolve, reject) => {
    const socket = io(SERVER_URL, {
      auth: token === undefined ? {} : { token },
      reconnection: false,
      timeout: 5000,
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (err) => {
      socket.close();
      reject(err);
    });
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve) => {
    socket.timeout(5000).emit(event, payload, (err, response) => {
      if (err) resolve({ ok: false, error: "ack timeout" });
      else resolve(response);
    });
  });
}

let a;
let b;
let c;

try {
  // 1. No token rejected
  await connectClient(undefined)
    .then(() => check("Reject connection without token", false, "connected unexpectedly"))
    .catch(() => check("Reject connection without token", true));

  // 2. Garbage token rejected
  await connectClient("garbage.jwt.token")
    .then(() => check("Reject connection with garbage token", false, "connected unexpectedly"))
    .catch(() => check("Reject connection with garbage token", true));

  // 3. Connect A, B, C
  [a, b, c] = await Promise.all([
    connectClient(TOKEN_A),
    connectClient(TOKEN_B),
    connectClient(TOKEN_C),
  ]);

  // 4. Non-member C cannot join room
  const joinC = await emitAck(c, EVENTS.ROOM_JOIN, { projectId: PROJECT_ID });
  check("Non-member C cannot join room", joinC?.ok === false);

  // 5. Members A and B can join
  const [joinA, joinB] = await Promise.all([
    emitAck(a, EVENTS.ROOM_JOIN, { projectId: PROJECT_ID }),
    emitAck(b, EVENTS.ROOM_JOIN, { projectId: PROJECT_ID }),
  ]);
  check("Members A and B can join room", joinA?.ok === true && joinB?.ok === true);

  // 6. A sends message -> B receives message:new and A gets ack
  const testClientId = crypto.randomUUID();
  let receivedByB = null;
  const msgPromise = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 5000);
    b.once(EVENTS.MESSAGE_NEW, (msg) => {
      if (msg.clientId === testClientId) {
        clearTimeout(timer);
        resolve(msg);
      }
    });
  });

  const sendAck = await emitAck(a, EVENTS.MESSAGE_SEND, {
    projectId: PROJECT_ID,
    text: "Smoke test message",
    clientId: testClientId,
  });
  receivedByB = await msgPromise;
  check(
    "A sends message, gets ack, and B receives message:new",
    sendAck?.ok === true && Boolean(receivedByB?._id)
  );

  // 7. Duplicate clientId creates ONE message
  const dupAck = await emitAck(a, EVENTS.MESSAGE_SEND, {
    projectId: PROJECT_ID,
    text: "Smoke test message",
    clientId: testClientId,
  });
  check(
    "Duplicate clientId returns same message ID",
    dupAck?.ok === true && String(dupAck.message?._id) === String(sendAck.message?._id)
  );

  // 8. Empty and 2001-char messages rejected
  const emptyAck = await emitAck(a, EVENTS.MESSAGE_SEND, {
    projectId: PROJECT_ID,
    text: "   ",
    clientId: crypto.randomUUID(),
  });
  const longAck = await emitAck(a, EVENTS.MESSAGE_SEND, {
    projectId: PROJECT_ID,
    text: "x".repeat(2001),
    clientId: crypto.randomUUID(),
  });
  check(
    "Empty and 2001-char messages rejected",
    emptyAck?.ok === false && longAck?.ok === false
  );

  // 9. Typing: B receives, A does NOT receive own typing
  let bSawTyping = false;
  let aSawOwnTyping = false;
  const onBTyping = (p) => {
    if (p?.isTyping) bSawTyping = true;
  };
  const onATyping = () => {
    aSawOwnTyping = true;
  };
  b.on(EVENTS.TYPING, onBTyping);
  a.on(EVENTS.TYPING, onATyping);
  a.emit(EVENTS.TYPING_START, { projectId: PROJECT_ID });
  await new Promise((r) => setTimeout(r, 400));
  b.off(EVENTS.TYPING, onBTyping);
  a.off(EVENTS.TYPING, onATyping);
  check("Typing reaches B and not sender A", bSawTyping && !aSawOwnTyping);

  // 10. Burst of 12 messages triggers rate limiter
  const burstResults = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      emitAck(a, EVENTS.MESSAGE_SEND, {
        projectId: PROJECT_ID,
        text: `Burst #${i + 1}`,
        clientId: crypto.randomUUID(),
      })
    )
  );
  const rateLimited = burstResults.some(
    (r) => r?.ok === false && /too quickly/i.test(r?.error || "")
  );
  check("Burst of 12 messages triggers rate limit", rateLimited);
} finally {
  a?.close();
  b?.close();
  c?.close();
  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}
