import { create } from "zustand";
import { persist } from "zustand/middleware";

const applyColorScheme = (mode: "light" | "dark") => {
  document.documentElement.style.colorScheme = mode;
  document.documentElement.setAttribute("data-theme", mode);
};

interface ThemeState {
  mode: "light" | "dark";
  toggleMode: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "light",
      toggleMode: () =>
        set((state) => {
          const next = state.mode === "light" ? "dark" : "light";
          applyColorScheme(next);
          return { mode: next };
        }),
    }),
    {
      name: "taskflow-theme",
      onRehydrateStorage: () => (state) => {
        if (state) applyColorScheme(state.mode);
      },
    }
  )
);

export const useThemeMode = () => useThemeStore((s) => s.mode);
