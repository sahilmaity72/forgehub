// Pure message validator: zero Mongoose or socket.io imports so unit tests
// stay fast and isolated.
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const CLIENT_ID_REGEX = /^[A-Za-z0-9-]{8,64}$/;

export const MAX_MESSAGE_LENGTH = 2000;

export function isValidObjectIdString(value) {
  return typeof value === "string" && OBJECT_ID_REGEX.test(value);
}

/**
 * Validate a chat `message:send` payload using an allow-list.
 * Never copies sender or timestamps from the client.
 * @param {object} payload
 * @returns {{ error?: string, updates?: { projectId: string, text: string, clientId: string } }}
 */
export function validateMessageInput(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { error: "Invalid message payload" };
  }

  const { projectId, text, clientId } = payload;

  if (!isValidObjectIdString(projectId)) {
    return { error: "Invalid project ID" };
  }

  if (typeof text !== "string") {
    return { error: "Message text must be a string" };
  }

  const trimmedText = text.trim();
  if (trimmedText.length < 1) {
    return { error: "Message cannot be empty" };
  }
  if (trimmedText.length > MAX_MESSAGE_LENGTH) {
    return { error: `Message must be at most ${MAX_MESSAGE_LENGTH} characters` };
  }

  if (typeof clientId !== "string" || !CLIENT_ID_REGEX.test(clientId)) {
    return {
      error: "clientId must be 8-64 letters, digits, or hyphens",
    };
  }

  return {
    updates: {
      projectId,
      text: trimmedText,
      clientId,
    },
  };
}
