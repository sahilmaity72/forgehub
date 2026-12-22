import api from "./api";

export async function getTeam(projectId) {
  const response = await api.get(`/projects/${projectId}/team`);
  return response.data;
}

export async function updateMemberRole(projectId, userId, role) {
  const response = await api.patch(`/projects/${projectId}/team/${userId}/role`, {
    role,
  });
  return response.data;
}

export async function removeMember(projectId, userId) {
  const response = await api.delete(`/projects/${projectId}/team/${userId}`);
  return response.data;
}
