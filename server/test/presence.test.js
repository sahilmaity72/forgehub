import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PresenceTracker } from "../sockets/presence.js";

describe("PresenceTracker", () => {
  it("keeps a user online across two tabs until the last socket leaves", () => {
    const tracker = new PresenceTracker();
    tracker.add("p1", "u1", "s1");
    tracker.add("p1", "u1", "s2");
    assert.deepEqual(tracker.onlineUsers("p1"), ["u1"]);

    const first = tracker.remove("s1");
    assert.deepEqual(first, [{ projectId: "p1", userId: "u1", wentOffline: false }]);
    assert.deepEqual(tracker.onlineUsers("p1"), ["u1"]);

    const second = tracker.remove("s2");
    assert.deepEqual(second, [{ projectId: "p1", userId: "u1", wentOffline: true }]);
    assert.deepEqual(tracker.onlineUsers("p1"), []);
  });

  it("returns sorted unique user IDs per project", () => {
    const tracker = new PresenceTracker();
    tracker.add("p1", "u3", "s1");
    tracker.add("p1", "u1", "s2");
    tracker.add("p1", "u2", "s3");
    tracker.add("p1", "u1", "s4");
    assert.deepEqual(tracker.onlineUsers("p1"), ["u1", "u2", "u3"]);
  });

  it("handles unknown sockets safely", () => {
    const tracker = new PresenceTracker();
    assert.deepEqual(tracker.remove("never-seen"), []);
    assert.deepEqual(tracker.onlineUsers("unknown-project"), []);
  });

  it("cleans up a socket across multiple projects on disconnect", () => {
    const tracker = new PresenceTracker();
    tracker.add("p1", "u1", "s1");
    tracker.add("p2", "u1", "s1");
    tracker.add("p2", "u2", "s2");

    const changes = tracker.remove("s1");
    assert.equal(changes.length, 2);
    assert.deepEqual(tracker.onlineUsers("p1"), []);
    assert.deepEqual(tracker.onlineUsers("p2"), ["u2"]);
  });
});
