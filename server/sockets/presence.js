// Pure in-memory presence tracker (no Mongoose, no socket.io imports).
// Tracks which socket IDs belong to each (projectId, userId) pair so a user
// with two open browser tabs stays online until their LAST socket leaves.

export class PresenceTracker {
  constructor() {
    // projectId -> Map(userId -> Set(socketId))
    this.byProject = new Map();
    // socketId -> Set(projectId) for fast cleanup on disconnect
    this.bySocket = new Map();
  }

  add(projectId, userId, socketId) {
    const pId = String(projectId);
    const uId = String(userId);
    const sId = String(socketId);

    if (!this.byProject.has(pId)) this.byProject.set(pId, new Map());
    const users = this.byProject.get(pId);

    if (!users.has(uId)) users.set(uId, new Set());
    users.get(uId).add(sId);

    if (!this.bySocket.has(sId)) this.bySocket.set(sId, new Set());
    this.bySocket.get(sId).add(pId);
  }

  removeFromProject(projectId, socketId) {
    const pId = String(projectId);
    const sId = String(socketId);
    const users = this.byProject.get(pId);
    if (!users) return null;

    let affected = null;
    for (const [uId, sockets] of users.entries()) {
      if (sockets.delete(sId)) {
        const wentOffline = sockets.size === 0;
        if (wentOffline) users.delete(uId);
        if (users.size === 0) this.byProject.delete(pId);
        affected = { projectId: pId, userId: uId, wentOffline };
        break;
      }
    }

    const joined = this.bySocket.get(sId);
    if (joined) {
      joined.delete(pId);
      if (joined.size === 0) this.bySocket.delete(sId);
    }

    return affected;
  }

  // Remove a socket from every project room it joined and report each change.
  remove(socketId) {
    const sId = String(socketId);
    const joined = this.bySocket.get(sId);
    if (!joined) return [];

    const projectIds = Array.from(joined);
    const results = [];
    for (const pId of projectIds) {
      const entry = this.removeFromProject(pId, sId);
      if (entry) results.push(entry);
    }
    return results;
  }

  onlineUsers(projectId) {
    const users = this.byProject.get(String(projectId));
    if (!users) return [];
    return Array.from(users.keys()).sort();
  }
}
