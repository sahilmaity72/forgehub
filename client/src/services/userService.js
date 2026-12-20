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

export async function getPublicProfile(userId) {
  const response = await api.get(`/users/${userId}`);
  return response.data;
}
