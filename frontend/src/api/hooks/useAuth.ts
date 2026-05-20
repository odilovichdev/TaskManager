import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import api from "../axios";
import { useAuthStore } from "../../stores/authStore";
import { disconnectSocket } from "../../socket/socket";
import type { User } from "../../types";

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  accessToken: string;
  user: User;
}

export const useLogin = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation<LoginResponse, unknown, LoginPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<LoginResponse>("/auth/login", payload);
      return data;
    },
    onSuccess: (data) => {
      // Clear any stale data from a previous user session.
      queryClient.clear();
      setAuth(data.user, data.accessToken);
      navigate("/dashboard");
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { status?: number; data?: { message?: string } };
      };
      const status = err?.response?.status;

      let msg: string;
      if (status === 429) {
        msg = "Juda ko'p urinish. 1 daqiqadan keyin qayta urinib ko'ring.";
      } else if (status === 401) {
        msg = "Email yoki parol noto'g'ri";
      } else {
        msg =
          err?.response?.data?.message ||
          "Login failed. Please check your credentials.";
      }
      enqueueSnackbar(msg, { variant: "error" });
    },
  });
};

export const useLogout = () => {
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Best-effort — server clears refresh cookie + DB token. If it fails
      // (network down, expired access token), we still log out client-side.
      try {
        await api.post("/auth/logout");
      } catch {
        /* ignore — local cleanup must happen regardless */
      }
    },
    onSettled: () => {
      // Order matters: disconnect socket BEFORE clearing token, so the
      // socket can send the disconnect frame; then wipe state and cache.
      disconnectSocket();
      logout();
      queryClient.clear();
      navigate("/login", { replace: true });
    },
  });
};

interface UpdateMePayload {
  email?: string;
  fullName?: string;
}

interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

/**
 * Update the current user's own profile (email + fullName).
 * No `user:update` permission required — handled by /auth/me PATCH.
 */
export const useUpdateMe = () => {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation<User, unknown, UpdateMePayload>({
    mutationFn: async (payload) => {
      const { data } = await api.patch<User>("/auth/me", payload);
      return data;
    },
    onSuccess: (data) => {
      setUser(data);
      queryClient.setQueryData(["auth", "me"], data);
      enqueueSnackbar("Profil yangilandi", { variant: "success" });
    },
    onError: (error: unknown) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Profilni yangilashda xato";
      enqueueSnackbar(msg, { variant: "error" });
    },
  });
};

/**
 * Change own password. Server returns a fresh accessToken because the refresh
 * token is rotated — store it so subsequent requests don't 401.
 */
export const useChangePassword = () => {
  const { enqueueSnackbar } = useSnackbar();

  return useMutation<
    { accessToken: string; message: string },
    unknown,
    ChangePasswordPayload
  >({
    mutationFn: async (payload) => {
      const { data } = await api.post<{
        accessToken: string;
        message: string;
      }>("/auth/change-password", payload);
      return data;
    },
    onSuccess: (data) => {
      localStorage.setItem("accessToken", data.accessToken);
      enqueueSnackbar(data.message || "Parol o'zgartirildi", {
        variant: "success",
      });
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { status?: number; data?: { message?: string } };
      };
      let msg: string;
      if (err?.response?.status === 429) {
        msg = "Juda ko'p urinish. Bir oz kuting.";
      } else {
        msg =
          err?.response?.data?.message || "Parolni o'zgartirishda xato";
      }
      enqueueSnackbar(msg, { variant: "error" });
    },
  });
};

/**
 * Hydrates the `user` from /auth/me on every mount. Call this once in the
 * app shell (AppLayout) so:
 *  1. After page reload, stale persisted user is replaced with fresh server state.
 *  2. If account was deactivated or deleted, the next render sees the 401 and
 *     the axios interceptor logs the user out.
 */
export const useGetMe = () => {
  const setUser = useAuthStore((s) => s.setUser);
  const hasToken = !!localStorage.getItem("accessToken");

  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const { data } = await api.get<User>("/auth/me");
      return data;
    },
    enabled: hasToken,
    staleTime: 5 * 60 * 1000, // 5 min — avoid refetching on every navigation
  });

  // Side effects belong outside queryFn (React Query v5 best practice).
  useEffect(() => {
    if (query.data) setUser(query.data);
  }, [query.data, setUser]);

  return query;
};
