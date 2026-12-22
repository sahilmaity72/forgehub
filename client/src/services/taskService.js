import api from "./api";

export async function listTasks(projectId, params = {}) {
  const response = await api.get(`/projects/${projectId}/tasks`, { params });
  return response.data;
}

export async function getTaskStats(projectId) {
  const response = await api.get(`/projects/${projectId}/tasks/stats`);
  return response.data;
}

export async function createTask(projectId, data) {
  const response = await api.post(`/projects/${projectId}/tasks`, data);
  return response.data;
}

export async function updateTask(projectId, taskId, data) {
  const response = await api.patch(`/projects/${projectId}/tasks/${taskId}`, data);
  return response.data;
}

export async function moveTask(projectId, taskId, payload) {
  const response = await api.patch(
    `/projects/${projectId}/tasks/${taskId}/move`,
    payload
  );
  return response.data;
}

export async function deleteTask(projectId, taskId) {
  const response = await api.delete(`/projects/${projectId}/tasks/${taskId}`);
  return response.data;
}

export async function getMyTasks() {
  const response = await api.get("/tasks/mine");
  return response.data;
}
