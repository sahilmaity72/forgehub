import api from "./api";

export async function submitReport(payload) {
  const { data } = await api.post("/reports", payload);
  return data;
}
