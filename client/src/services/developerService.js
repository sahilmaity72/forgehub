import api from "./api";

export async function listDevelopers(params = {}, options = {}) {
  const response = await api.get("/users", {
    params,
    signal: options.signal,
  });
  return response.data;
}
