import api from "./api";

export async function createRequest(projectId, data) {
  const response = await api.post(`/projects/${projectId}/requests`, data);
  return response.data;
}

export async function withdrawRequest(requestId) {
  const response = await api.patch(`/requests/${requestId}/withdraw`);
  return response.data;
}

export async function acceptRequest(requestId, role) {
  const body = role ? { role } : {};
  const response = await api.patch(`/requests/${requestId}/accept`, body);
  return response.data;
}

export async function rejectRequest(requestId, note = "") {
  const response = await api.patch(`/requests/${requestId}/reject`, { note });
  return response.data;
}

export async function listProjectRequests(projectId, params = {}, options = {}) {
  const response = await api.get(`/projects/${projectId}/requests`, {
    params,
    signal: options.signal,
  });
  return response.data;
}

export async function listMyRequests(params = {}, options = {}) {
  const response = await api.get("/requests/mine", {
    params,
    signal: options.signal,
  });
  return response.data;
}

export async function getPendingCount() {
  const response = await api.get("/requests/pending-count");
  return response.data;
}
