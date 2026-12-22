import api from "./api";

export async function listNotifications(params = {}, options = {}) {
  const response = await api.get("/notifications", { params, ...options });
  return response.data;
}

export async function getUnreadCount(options = {}) {
  const response = await api.get("/notifications/unread-count", options);
  return response.data;
}

export async function markRead(id) {
  const response = await api.patch(`/notifications/${id}/read`);
  return response.data;
}

export async function markAllRead(opts = {}) {
  const response = await api.patch("/notifications/read-all", opts);
  return response.data;
}

export async function deleteNotification(id) {
  const response = await api.delete(`/notifications/${id}`);
  return response.data;
}

export async function getPreferences(options = {}) {
  const response = await api.get("/users/me/notification-preferences", options);
  return response.data;
}

export async function updatePreferences(updates) {
  const response = await api.put("/users/me/notification-preferences", updates);
  return response.data;
}
