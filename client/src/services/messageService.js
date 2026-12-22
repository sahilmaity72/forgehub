import api from "./api";

export async function listMessages(projectId, params = {}) {
  const response = await api.get(`/projects/${projectId}/messages`, { params });
  return response.data;
}
