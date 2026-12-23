import api from "./api";

export async function getAdminStats(options = {}) {
  const { data } = await api.get("/admin/stats", { signal: options.signal });
  return data;
}

export async function listAdminUsers(params = {}, options = {}) {
  const { data } = await api.get("/admin/users", {
    params,
    signal: options.signal,
  });
  return data;
}

export async function getAdminUser(id, options = {}) {
  const { data } = await api.get(`/admin/users/${id}`, { signal: options.signal });
  return data;
}

export async function suspendAdminUser(id, reason) {
  const { data } = await api.post(`/admin/users/${id}/suspend`, { reason });
  return data;
}

export async function unsuspendAdminUser(id) {
  const { data } = await api.post(`/admin/users/${id}/unsuspend`);
  return data;
}

export async function listAdminReports(params = {}, options = {}) {
  const { data } = await api.get("/admin/reports", {
    params,
    signal: options.signal,
  });
  return data;
}

export async function getAdminReport(id, options = {}) {
  const { data } = await api.get(`/admin/reports/${id}`, { signal: options.signal });
  return data;
}

export async function resolveAdminReport(id, payload) {
  const { data } = await api.post(`/admin/reports/${id}/resolve`, payload);
  return data;
}

export async function listAdminShowcases(params = {}, options = {}) {
  const { data } = await api.get("/admin/showcases", {
    params,
    signal: options.signal,
  });
  return data;
}

export async function hideAdminShowcase(id, reason) {
  const { data } = await api.post(`/admin/showcases/${id}/hide`, { reason });
  return data;
}

export async function restoreAdminShowcase(id) {
  const { data } = await api.post(`/admin/showcases/${id}/restore`);
  return data;
}

export async function featureAdminShowcase(id) {
  const { data } = await api.post(`/admin/showcases/${id}/feature`);
  return data;
}

export async function unfeatureAdminShowcase(id) {
  const { data } = await api.post(`/admin/showcases/${id}/unfeature`);
  return data;
}

export async function listAdminProjects(params = {}, options = {}) {
  const { data } = await api.get("/admin/projects", {
    params,
    signal: options.signal,
  });
  return data;
}

export async function deleteAdminProject(id, reason) {
  const { data } = await api.delete(`/admin/projects/${id}`, {
    data: { reason },
  });
  return data;
}

export async function getAuditLog(params = {}, options = {}) {
  const { data } = await api.get("/admin/audit", {
    params,
    signal: options.signal,
  });
  return data;
}
