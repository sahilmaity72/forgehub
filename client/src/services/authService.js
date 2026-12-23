import api from "./api";

export async function register(data) {
  const response = await api.post("/auth/register", data);
  return response.data;
}

export async function login(data) {
  const response = await api.post("/auth/login", data);
  return response.data;
}

export async function getMe() {
  const response = await api.get("/auth/me");
  return response.data;
}

export async function verifyEmail(token) {
  const response = await api.post("/auth/verify-email", { token }, { skipAuthRedirect: true });
  return response.data;
}

export async function resendVerification() {
  const response = await api.post("/auth/resend-verification");
  return response.data;
}

export async function forgotPassword(email) {
  const response = await api.post("/auth/forgot-password", { email }, { skipAuthRedirect: true });
  return response.data;
}

export async function resetPassword(token, password) {
  const response = await api.post(
    "/auth/reset-password",
    { token, password },
    { skipAuthRedirect: true }
  );
  return response.data;
}
