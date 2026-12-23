import api from "./api";

export async function getMyProfile() {
  const response = await api.get("/users/me");
  return response.data;
}

export async function updateMyProfile(profileData) {
  const response = await api.patch("/users/me", profileData);
  return response.data;
}

export async function uploadAvatar(file) {
  const formData = new FormData();
  formData.append("avatar", file);
  const response = await api.post("/users/me/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function removeAvatar() {
  const response = await api.delete("/users/me/avatar");
  return response.data;
}

export async function uploadBanner(file) {
  const formData = new FormData();
  formData.append("banner", file);
  const response = await api.post("/users/me/banner", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function removeBanner() {
  const response = await api.delete("/users/me/banner");
  return response.data;
}

export async function getPublicProfile(userId) {
  const response = await api.get(`/users/${userId}`);
  return response.data;
}

export async function getPublicProfileByUsername(username) {
  const response = await api.get(`/users/u/${encodeURIComponent(username)}`);
  return response.data;
}

export async function changePassword(currentPassword, newPassword) {
  const response = await api.post("/users/me/change-password", {
    currentPassword,
    newPassword,
  });
  return response.data;
}

export async function updateEmail(email, currentPassword) {
  const response = await api.patch("/users/me/email", { email, currentPassword });
  return response.data;
}

export async function updateUsername(username) {
  const response = await api.patch("/users/me/username", { username });
  return response.data;
}

export async function logoutAllSessions() {
  const response = await api.post("/users/me/logout-all");
  return response.data;
}

export async function deleteMyAccount(currentPassword, confirm) {
  const response = await api.delete("/users/me", {
    data: { currentPassword, confirm },
  });
  return response.data;
}
