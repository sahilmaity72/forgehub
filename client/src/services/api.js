import axios from "axios";
import toast from "react-hot-toast";

// Single shared localStorage key so every file reads and clears the same token.
export const TOKEN_KEY = "forgehub_token";
export const SUSPENDED_REASON_KEY = "forgehub_suspended_reason";

const STATUS_FALLBACK_MESSAGES = {
  400: "Please check your input and try again.",
  401: "Your session has expired. Please log in again.",
  403: "You don't have permission to perform this action.",
  404: "The requested resource could not be found.",
  409: "This action conflicts with the current state. Please refresh and try again.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on the server. Please try again later.",
};

// Normalize Axios errors into a consistent shape without firing duplicate toasts.
export function normalizeApiError(error, fallback = "Something went wrong. Please try again.") {
  if (!error?.response) {
    const isTimeout = error?.code === "ECONNABORTED";
    return {
      status: 0,
      isNetworkError: true,
      message: isTimeout
        ? "The request timed out. Please try again."
        : "Network error. Check your connection and make sure the server is running.",
    };
  }

  const status = error.response.status;
  const serverMessage = error.response.data?.message;
  const defaultMessage =
    STATUS_FALLBACK_MESSAGES[status] ||
    (status >= 500 ? STATUS_FALLBACK_MESSAGES[500] : fallback);

  return {
    status,
    isNetworkError: false,
    message: typeof serverMessage === "string" && serverMessage.trim()
      ? serverMessage
      : defaultMessage,
  };
}

// Show a toast with a stable ID so rapid identical failures don't stack duplicates.
export function notifyApiError(error, fallback) {
  const { status, message } = error?.normalized || normalizeApiError(error, fallback);
  toast.error(message, { id: `api-err-${status}-${message}` });
  return message;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: attach the saved JWT to every outgoing request.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: normalize errors consistently and handle 401 expiry.
api.interceptors.response.use(
  (response) => {
    window.dispatchEvent(
      new CustomEvent("forgehub:server-status", { detail: { reachable: true } })
    );
    return response;
  },
  (error) => {
    if (!error?.response && error?.code !== "ERR_CANCELED") {
      window.dispatchEvent(
        new CustomEvent("forgehub:server-status", { detail: { reachable: false } })
      );
    }
    const requestUrl = error.config?.url || "";
    const isAuthFormRequest =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");
    const skipAuthRedirect = Boolean(error.config?.skipAuthRedirect);

    error.normalized = normalizeApiError(error);

    if (
      error.response?.status === 403 &&
      error.response?.data?.code === "ACCOUNT_SUSPENDED" &&
      !isAuthFormRequest &&
      !skipAuthRedirect
    ) {
      const reason = error.response?.data?.reason || "";
      sessionStorage.setItem(SUSPENDED_REASON_KEY, reason);
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== "/suspended") {
        window.location.href = "/suspended";
      }
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !isAuthFormRequest && !skipAuthRedirect) {
      localStorage.removeItem(TOKEN_KEY);
      // Guard against reloading if the user is already on /login.
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
