import api from "./api";

// All GitHub calls go strictly through ForgeHub's backend proxy (never api.github.com)
// so any GITHUB_TOKEN stays secret on the server and responses share one cache.

export async function getGithubUser(username, options = {}) {
  const response = await api.get(
    `/github/users/${encodeURIComponent(username)}`,
    options
  );
  return response.data;
}

export async function getGithubRepos(username, params = {}, options = {}) {
  const response = await api.get(
    `/github/users/${encodeURIComponent(username)}/repos`,
    { params, ...options }
  );
  return response.data;
}

export async function getGithubRepo(owner, repo, options = {}) {
  const response = await api.get(
    `/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    options
  );
  return response.data;
}

export async function linkGithub(username) {
  const response = await api.put("/users/me/github", { username });
  return response.data;
}

export async function unlinkGithub() {
  const response = await api.delete("/users/me/github");
  return response.data;
}

export async function connectProjectRepo(projectId, repo) {
  const response = await api.put(`/projects/${projectId}/github`, { repo });
  return response.data;
}

export async function disconnectProjectRepo(projectId) {
  const response = await api.delete(`/projects/${projectId}/github`);
  return response.data;
}

export async function getProjectGithub(projectId, options = {}) {
  const response = await api.get(`/projects/${projectId}/github`, options);
  return response.data;
}
