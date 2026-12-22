import api from "./api";

// Public showcase endpoints pass skipAuthRedirect so an expired token never
// forces a stranger or guest off a public page onto /login.

export async function listShowcases(params = {}, options = {}) {
  const { data } = await api.get("/showcase", {
    params,
    signal: options.signal,
    skipAuthRedirect: true,
  });
  return data;
}

export async function getFeaturedShowcases(options = {}) {
  const { data } = await api.get("/showcase/featured", {
    signal: options.signal,
    skipAuthRedirect: true,
  });
  return data;
}

export async function getShowcase(slug, options = {}) {
  const { data } = await api.get(`/showcase/${encodeURIComponent(slug)}`, {
    signal: options.signal,
    skipAuthRedirect: true,
  });
  return data;
}

// Personal engagement state for a logged-in viewer (kept separate from public cache).
export async function getViewerState(slugs = [], options = {}) {
  const cleaned = slugs.filter(Boolean).slice(0, 24);
  if (cleaned.length === 0) return { liked: [], bookmarked: [] };
  const { data } = await api.get("/showcase/state", {
    params: { slugs: cleaned.join(",") },
    signal: options.signal,
    skipAuthRedirect: true,
  });
  return data;
}

export async function likeShowcase(slug) {
  const { data } = await api.put(`/showcase/${encodeURIComponent(slug)}/like`);
  return data;
}

export async function unlikeShowcase(slug) {
  const { data } = await api.delete(`/showcase/${encodeURIComponent(slug)}/like`);
  return data;
}

export async function bookmarkShowcase(slug) {
  const { data } = await api.put(`/showcase/${encodeURIComponent(slug)}/bookmark`);
  return data;
}

export async function unbookmarkShowcase(slug) {
  const { data } = await api.delete(`/showcase/${encodeURIComponent(slug)}/bookmark`);
  return data;
}

export async function getMyBookmarks(params = {}, options = {}) {
  const { data } = await api.get("/showcase/bookmarks/mine", {
    params,
    signal: options.signal,
  });
  return data;
}

// Owner & member management routes under /api/projects/:id/showcase.
export async function getOwnerShowcase(projectId, options = {}) {
  const { data } = await api.get(`/projects/${projectId}/showcase`, {
    signal: options.signal,
  });
  return data;
}

export async function saveOwnerShowcase(projectId, payload) {
  const { data } = await api.put(`/projects/${projectId}/showcase`, payload);
  return data;
}

export async function deleteOwnerShowcase(projectId) {
  const { data } = await api.delete(`/projects/${projectId}/showcase`);
  return data;
}

export async function publishShowcase(projectId) {
  const { data } = await api.post(`/projects/${projectId}/showcase/publish`);
  return data;
}

export async function unpublishShowcase(projectId) {
  const { data } = await api.post(`/projects/${projectId}/showcase/unpublish`);
  return data;
}

export async function uploadScreenshot(projectId, file) {
  const formData = new FormData();
  formData.append("screenshot", file);
  const { data } = await api.post(
    `/projects/${projectId}/showcase/screenshots`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30000,
    }
  );
  return data;
}

export async function updateScreenshotMeta(projectId, shotId, meta) {
  const { data } = await api.patch(
    `/projects/${projectId}/showcase/screenshots/${shotId}`,
    meta
  );
  return data;
}

export async function deleteScreenshot(projectId, shotId) {
  const { data } = await api.delete(
    `/projects/${projectId}/showcase/screenshots/${shotId}`
  );
  return data;
}

export async function reorderScreenshots(projectId, order) {
  const { data } = await api.put(
    `/projects/${projectId}/showcase/screenshots/order`,
    { order }
  );
  return data;
}

export async function updateMyShowcaseVisibility(projectId, hidden) {
  const { data } = await api.patch(`/projects/${projectId}/showcase/visibility`, {
    hidden: Boolean(hidden),
  });
  return data;
}
