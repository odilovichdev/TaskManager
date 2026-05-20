import axios from "axios";
import { enqueueSnackbar } from "notistack";
import i18n from "../i18n/i18n";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

// Request interceptor — attach access token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers["Authorization"] = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token as string);
    }
  });
  failedQueue = [];
};

// Response interceptor — handle 401 with refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Network error — server not reachable
    if (!error.response) {
      enqueueSnackbar(i18n.t("common.noConnection"), {
        variant: "error",
        preventDuplicate: true,
        autoHideDuration: 3000,
      });
      return Promise.reject(error);
    }

    if (error.response?.status === 403) {
      enqueueSnackbar(i18n.t("common.forbidden"), {
        variant: "error",
        preventDuplicate: true,
        autoHideDuration: 3000,
      });
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers["Authorization"] = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL || "http://localhost:3000/api"}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newToken: string = data.accessToken;
        localStorage.setItem("accessToken", newToken);
        api.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
        processQueue(null, newToken);
        originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Clear ALL auth state — accessToken AND persisted user.
        // Otherwise after the redirect Zustand still hydrates `user` from
        // localStorage and ProtectedRoute thinks we're authenticated.
        localStorage.removeItem("accessToken");
        localStorage.removeItem("auth-storage");
        // Hard navigation so React Query cache and in-memory state reset.
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
