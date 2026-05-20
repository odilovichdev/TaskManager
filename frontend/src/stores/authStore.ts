import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "../types";

/**
 * Access token is stored in localStorage["accessToken"] (read by axios + socket).
 * Persisted user is the source of truth for "is authenticated" while the JS
 * heap is empty (e.g. after a hard reload). On logout / refresh failure,
 * BOTH the token and persist key must be cleared.
 */
interface AuthState {
  user: User | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setAuth: (user, accessToken) => {
        localStorage.setItem("accessToken", accessToken);
        set({ user });
      },
      logout: () => {
        localStorage.removeItem("accessToken");
        set({ user: null });
      },
      setUser: (user) => set({ user }),
    }),
    {
      name: "auth-storage",
      partialize: (s) => ({ user: s.user }),
    },
  ),
);

export const useUser = () => useAuthStore((s) => s.user);
export const useIsAuthenticated = () => useAuthStore((s) => !!s.user);
