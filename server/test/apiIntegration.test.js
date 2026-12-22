import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Project from "../models/Project.js";
import CollaborationRequest from "../models/CollaborationRequest.js";
import Task from "../models/Task.js";

// Isolated controller/middleware tests: never connect to MONGO_URI.
// Set env vars BEFORE importing controllers dynamically, because static ES module
// imports are hoisted and run before top-level code — and projectController ->
// showcaseService -> config/cloudinary.js throws if NODE_ENV !== "test".
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "isolated-test-secret-key-for-forgehub-unit-tests";

const { login, register } = await import("../controllers/authController.js");
const { protect } = await import("../middleware/authMiddleware.js");
const {
  createProject,
  deleteProject,
  updateProject,
} = await import("../controllers/projectController.js");
const {
  acceptRequest,
  createRequest,
} = await import("../controllers/requestController.js");
const { updateMemberRole } = await import("../controllers/teamController.js");
const {
  createTask,
  deleteTask,
  updateTask,
} = await import("../controllers/taskController.js");

function makeRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function makeSelectQuery(value) {
  return {
    select() {
      return Promise.resolve(value);
    },
  };
}

const originals = new Map();
function stubMethod(obj, method, fn) {
  const key = `${obj.modelName || obj.name}.${method}`;
  if (!originals.has(key)) {
    originals.set(key, { obj, method, orig: obj[method] });
  }
  obj[method] = fn;
}

afterEach(() => {
  for (const { obj, method, orig } of originals.values()) {
    obj[method] = orig;
  }
  originals.clear();
});

describe("Auth controllers & protect middleware", () => {
  it("registers a new user and returns a JWT token", async () => {
    const newId = new mongoose.Types.ObjectId();
    stubMethod(User, "findOne", async () => null);
    stubMethod(User, "create", async (doc) => ({ _id: newId, ...doc }));

    const res = makeRes();
    await register(
      { body: { name: "Maya", email: "Maya@Test.com", password: "password123" } },
      res,
      (err) => {
        throw err;
      }
    );

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.email, "maya@test.com");
    assert.equal(res.body.password, undefined);
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    assert.equal(decoded.id, newId.toString());
  });

  it("rejects duplicate email registration with 409", async () => {
    stubMethod(User, "findOne", async () => ({ _id: new mongoose.Types.ObjectId() }));
    const res = makeRes();
    await register(
      { body: { name: "Maya", email: "maya@test.com", password: "password123" } },
      res,
      (err) => {
        throw err;
      }
    );
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.message, "Email already registered");
  });

  it("rejects invalid password on login with 401 and NoSQL object with 400", async () => {
    const hash = await bcrypt.hash("correct-password", 4);
    stubMethod(User, "findOne", () => makeSelectQuery({ _id: new mongoose.Types.ObjectId(), password: hash }));

    const res1 = makeRes();
    await login(
      { body: { email: "maya@test.com", password: "wrong-password" } },
      res1,
      (err) => {
        throw err;
      }
    );
    assert.equal(res1.statusCode, 401);

    const res2 = makeRes();
    await login(
      { body: { email: { $ne: "" }, password: "password123" } },
      res2,
      (err) => {
        throw err;
      }
    );
    assert.equal(res2.statusCode, 400);
  });

  it("rejects missing or invalid JWT in protect middleware with 401", async () => {
    const res1 = makeRes();
    await protect({ headers: {} }, res1, () => assert.fail("next should not be called"));
    assert.equal(res1.statusCode, 401);

    const res2 = makeRes();
    await protect(
      { headers: { authorization: "Bearer not.a.valid.jwt" } },
      res2,
      () => assert.fail("next should not be called")
    );
    assert.equal(res2.statusCode, 401);
  });
});

describe("Project ownership & creation", () => {
  let ownerId;
  let otherId;
  let projectId;

  beforeEach(() => {
    ownerId = new mongoose.Types.ObjectId();
    otherId = new mongoose.Types.ObjectId();
    projectId = new mongoose.Types.ObjectId();
  });

  it("creates a project using req.user._id and ignores forged owner/members", async () => {
    let createdDoc;
    stubMethod(Project, "create", async (doc) => {
      createdDoc = doc;
      return {
        _id: projectId,
        ...doc,
        async populate() {
          return this;
        },
      };
    });

    const res = makeRes();
    await createProject(
      {
        user: { _id: ownerId },
        body: {
          name: "ForgeHub Test",
          description: "A valid project description with enough characters.",
          category: "web",
          difficulty: "intermediate",
          maxTeamSize: 4,
          owner: otherId.toString(),
          members: [otherId.toString()],
        },
      },
      res,
      (err) => {
        throw err;
      }
    );

    assert.equal(res.statusCode, 201);
    assert.equal(String(createdDoc.owner), String(ownerId));
    assert.deepEqual(createdDoc.members.map(String), [String(ownerId)]);
    assert.equal(createdDoc.memberRoles[0].role, "other");
  });

  it("blocks non-owners from editing or deleting a project with 403", async () => {
    stubMethod(Project, "findById", () =>
      makeSelectQuery({ _id: projectId, owner: ownerId, members: [ownerId] })
    );

    const editRes = makeRes();
    await updateProject(
      { params: { id: projectId.toString() }, user: { _id: otherId }, body: { name: "Hacked" } },
      editRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(editRes.statusCode, 403);

    const delRes = makeRes();
    await deleteProject(
      { params: { id: projectId.toString() }, user: { _id: otherId } },
      delRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(delRes.statusCode, 403);
  });
});

describe("Collaboration & team security", () => {
  it("rejects duplicate pending join request with 409", async () => {
    const projectId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const applicantId = new mongoose.Types.ObjectId();

    stubMethod(CollaborationRequest, "exists", async () => ({ _id: "existing" }));

    const res = makeRes();
    await createRequest(
      {
        user: { _id: applicantId },
        project: {
          _id: projectId,
          status: "recruiting",
          owner: ownerId,
          members: [ownerId],
          maxTeamSize: 4,
        },
        body: { message: "Let me join", preferredRole: "backend" },
      },
      res,
      (err) => {
        throw err;
      }
    );
    assert.equal(res.statusCode, 409);
  });

  it("rejects join request when team is full with 409", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const m2 = new mongoose.Types.ObjectId();
    const applicantId = new mongoose.Types.ObjectId();

    const res = makeRes();
    await createRequest(
      {
        user: { _id: applicantId },
        project: {
          _id: new mongoose.Types.ObjectId(),
          status: "recruiting",
          owner: ownerId,
          members: [ownerId, m2],
          maxTeamSize: 2,
        },
        body: {},
      },
      res,
      (err) => {
        throw err;
      }
    );
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.message, "Team is full");
  });

  it("blocks unauthorized user from accepting a request or changing another member's role", async () => {
    const requestId = new mongoose.Types.ObjectId();
    const projectId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const memberId = new mongoose.Types.ObjectId();
    const outsiderId = new mongoose.Types.ObjectId();

    stubMethod(CollaborationRequest, "findById", async () => ({
      _id: requestId,
      project: projectId,
      applicant: outsiderId,
      preferredRole: "frontend",
      status: "pending",
    }));
    stubMethod(Project, "findById", async () => ({
      _id: projectId,
      owner: ownerId,
      members: [ownerId, memberId],
    }));

    const acceptRes = makeRes();
    await acceptRequest(
      { params: { id: requestId.toString() }, user: { _id: memberId }, body: {} },
      acceptRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(acceptRes.statusCode, 403);

    const roleRes = makeRes();
    await updateMemberRole(
      {
        params: { userId: ownerId.toString() },
        user: { _id: memberId },
        project: { _id: projectId, owner: ownerId, members: [ownerId, memberId] },
        body: { role: "devops" },
      },
      roleRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(roleRes.statusCode, 403);
  });
});

describe("Task creation, assignment, update & deletion authorization", () => {
  it("creates a task for a valid member and assigns initial position", async () => {
    const projectId = new mongoose.Types.ObjectId();
    const memberId = new mongoose.Types.ObjectId();

    stubMethod(Project, "exists", async () => ({ _id: projectId }));
    stubMethod(Task, "countDocuments", async () => 0);
    stubMethod(Task, "findOne", () => ({
      sort() {
        return {
          select() {
            return {
              lean: async () => null,
            };
          },
        };
      },
    }));
    stubMethod(Task, "create", async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
      async populate() {
        return this;
      },
    }));

    const res = makeRes();
    await createTask(
      {
        user: { _id: memberId },
        project: { _id: projectId, owner: memberId, members: [memberId] },
        body: { title: "Ship Stage A", assignee: memberId.toString(), priority: "high" },
      },
      res,
      (err) => {
        throw err;
      }
    );
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.position, 1000);
  });

  it("rejects assigning a task to a non-member with 400", async () => {
    const projectId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const outsiderId = new mongoose.Types.ObjectId();

    const res = makeRes();
    await createTask(
      {
        user: { _id: ownerId },
        project: { _id: projectId, owner: ownerId, members: [ownerId] },
        body: { title: "Bad assignment", assignee: outsiderId.toString() },
      },
      res,
      (err) => {
        throw err;
      }
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, "Assignee must be a current project member");
  });

  it("updates a task cleanly and blocks non-owner non-creator deletion with 403", async () => {
    const projectId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const creatorId = new mongoose.Types.ObjectId();
    const teammateId = new mongoose.Types.ObjectId();
    const taskId = new mongoose.Types.ObjectId();

    const taskDoc = {
      _id: taskId,
      project: projectId,
      title: "Original",
      status: "todo",
      createdBy: creatorId,
      assignee: null,
      async save() {
        return this;
      },
      async populate() {
        return this;
      },
      async deleteOne() {},
    };

    stubMethod(Task, "findOne", async () => taskDoc);

    const updateRes = makeRes();
    await updateTask(
      {
        params: { taskId: taskId.toString() },
        user: { _id: teammateId },
        project: { _id: projectId, owner: ownerId, members: [ownerId, creatorId, teammateId] },
        body: { title: "Updated Title" },
      },
      updateRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.body.title, "Updated Title");

    const deleteRes = makeRes();
    await deleteTask(
      {
        params: { taskId: taskId.toString() },
        user: { _id: teammateId },
        project: { _id: projectId, owner: ownerId, members: [ownerId, creatorId, teammateId] },
      },
      deleteRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(deleteRes.statusCode, 403);
  });
});
