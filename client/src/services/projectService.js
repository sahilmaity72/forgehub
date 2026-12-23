import api from "./api";

export async function listProjects(params = {}, options = {}) {
  // Passes all query params straight through, including sort=match.
  const response = await api.get("/projects", {
    params,
    signal: options.signal,
  });
  return response.data;
}

export async function getRecommended(limit = 6) {
  const response = await api.get("/projects/recommended", {
    params: { limit },
  });
  return response.data;
}

export async function getTrending(limit = 6, options = {}) {
  const response = await api.get("/projects/trending", {
    params: { limit },
    signal: options.signal,
  });
  return response.data;
}

export async function getRecommendedDevelopers(projectId, limit = 6, options = {}) {
  const response = await api.get(`/projects/${projectId}/recommended-developers`, {
    params: { limit },
    signal: options.signal,
  });
  return response.data;
}

export async function publishProject(id) {
  const response = await api.post(`/projects/${id}/publish`);
  return response.data;
}

export async function unpublishProject(id) {
  const response = await api.post(`/projects/${id}/unpublish`);
  return response.data;
}

export async function bookmarkProject(id) {
  const response = await api.put(`/projects/${id}/bookmark`);
  return response.data;
}

export async function unbookmarkProject(id) {
  const response = await api.delete(`/projects/${id}/bookmark`);
  return response.data;
}

export async function listSavedProjects(params = {}, options = {}) {
  const response = await api.get("/projects/bookmarks/mine", {
    params,
    signal: options.signal,
  });
  return response.data;
}

export async function getProject(id) {
  const response = await api.get(`/projects/${id}`);
  return response.data;
}

export async function getMyProjects() {
  const response = await api.get("/projects/mine");
  return response.data;
}

export async function createProject(data) {
  const response = await api.post("/projects", data);
  return response.data;
}

export async function updateProject(id, data) {
  const response = await api.patch(`/projects/${id}`, data);
  return response.data;
}

export async function deleteProject(id) {
  const response = await api.delete(`/projects/${id}`);
  return response.data;
}
