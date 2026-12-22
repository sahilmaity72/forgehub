import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_MESSAGE_LENGTH,
  validateMessageInput,
} from "../utils/messageValidators.js";

const VALID_PROJECT_ID = "507f1f77bcf86cd799439011";
const VALID_CLIENT_ID = "123e4567-e89b-12d3-a456-426614174000";

describe("validateMessageInput", () => {
  it("accepts a valid payload, trims text, and ignores disallowed fields", () => {
    const res = validateMessageInput({
      projectId: VALID_PROJECT_ID,
      text: "   Hello team!   ",
      clientId: VALID_CLIENT_ID,
      sender: "forged-sender",
      createdAt: "2020-01-01",
    });

    assert.equal(res.error, undefined);
    assert.deepEqual(res.updates, {
      projectId: VALID_PROJECT_ID,
      text: "Hello team!",
      clientId: VALID_CLIENT_ID,
    });
  });

  it("accepts exact length boundaries (1 and 2000 chars)", () => {
    assert.equal(
      validateMessageInput({
        projectId: VALID_PROJECT_ID,
        text: "a",
        clientId: "abcd1234",
      }).error,
      undefined
    );
    assert.equal(
      validateMessageInput({
        projectId: VALID_PROJECT_ID,
        text: "a".repeat(MAX_MESSAGE_LENGTH),
        clientId: "a".repeat(64),
      }).error,
      undefined
    );
  });

  it("rejects empty, whitespace-only, non-string, or >2000 char text", () => {
    assert.ok(validateMessageInput({ projectId: VALID_PROJECT_ID, text: "", clientId: VALID_CLIENT_ID }).error);
    assert.ok(validateMessageInput({ projectId: VALID_PROJECT_ID, text: "   \n\t ", clientId: VALID_CLIENT_ID }).error);
    assert.ok(validateMessageInput({ projectId: VALID_PROJECT_ID, text: 42, clientId: VALID_CLIENT_ID }).error);
    assert.ok(
      validateMessageInput({
        projectId: VALID_PROJECT_ID,
        text: "a".repeat(MAX_MESSAGE_LENGTH + 1),
        clientId: VALID_CLIENT_ID,
      }).error
    );
  });

  it("rejects invalid projectId and invalid clientId", () => {
    assert.ok(validateMessageInput({ projectId: "bad-id", text: "Hi", clientId: VALID_CLIENT_ID }).error);
    assert.ok(validateMessageInput({ projectId: VALID_PROJECT_ID, text: "Hi", clientId: "short" }).error);
    assert.ok(validateMessageInput({ projectId: VALID_PROJECT_ID, text: "Hi", clientId: "a".repeat(65) }).error);
    assert.ok(validateMessageInput({ projectId: VALID_PROJECT_ID, text: "Hi", clientId: "bad_chars!@#" }).error);
  });

  it("rejects non-object payloads", () => {
    assert.ok(validateMessageInput(null).error);
    assert.ok(validateMessageInput([]).error);
  });
});
