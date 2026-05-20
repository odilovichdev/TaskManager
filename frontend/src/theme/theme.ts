import { createTheme } from "@mui/material/styles";

const getDesignTokens = (mode: "light" | "dark") => ({
  palette: {
    mode,
    ...(mode === "light"
      ? {
          primary: {
            main: "#0369A1",
            dark: "#0F172A",
            light: "#38BDF8",
            contrastText: "#ffffff",
          },
          secondary: {
            main: "#334155",
            contrastText: "#ffffff",
          },
          background: {
            default: "#F8FAFC",
            paper: "#FFFFFF",
          },
          text: {
            primary: "#020617",
            secondary: "#64748B",
          },
          divider: "rgba(226,232,240,0.8)",
          action: {
            hover: "rgba(3,105,161,0.06)",
            selected: "rgba(226,232,240,0.8)",
            disabled: "rgba(100,116,139,0.4)",
          },
          success: { main: "#16A34A" },
          warning: { main: "#D97706" },
          error: { main: "#DC2626" },
        }
      : {
          primary: {
            main: "#38BDF8",
            dark: "#0369A1",
            light: "#7DD3FC",
            contrastText: "#0F172A",
          },
          secondary: {
            main: "#94A3B8",
            contrastText: "#0F172A",
          },
          background: {
            default: "#0F172A",
            paper: "#1E293B",
          },
          text: {
            primary: "#F1F5F9",
            secondary: "#94A3B8",
          },
          divider: "rgba(148,163,184,0.2)",
          action: {
            hover: "rgba(56,189,248,0.08)",
            selected: "rgba(51,65,85,0.8)",
            disabled: "rgba(148,163,184,0.3)",
          },
          success: { main: "#22C55E" },
          warning: { main: "#F59E0B" },
          error: { main: "#F87171" },
        }),
  },
  typography: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    h1: { fontWeight: 700, fontSize: "2rem" },
    h2: { fontWeight: 700, fontSize: "1.5rem" },
    h3: { fontWeight: 600, fontSize: "1.25rem" },
    h4: { fontWeight: 600, fontSize: "1.125rem" },
    h5: { fontWeight: 600, fontSize: "1rem" },
    h6: { fontWeight: 600, fontSize: "0.875rem" },
    body1: { fontSize: "0.875rem" },
    body2: { fontSize: "0.8125rem" },
    button: {
      fontWeight: 600,
      textTransform: "none" as const,
      fontSize: "0.875rem",
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          height: 40,
          padding: "0 20px",
          fontWeight: 600,
          cursor: "pointer",
          transition: "all 150ms ease",
          "&:hover": {
            transform: "translateY(-1px)",
            boxShadow: `0 4px 12px rgba(3,105,161,0.25)`,
          },
        },
        sizeLarge: {
          height: 48,
          padding: "0 24px",
          fontSize: "1rem",
        },
        sizeSmall: {
          height: 32,
          padding: "0 12px",
          fontSize: "0.8125rem",
        },
        contained: {
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined" as const,
        size: "small" as const,
      },
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            height: 48,
            borderRadius: 8,
            fontSize: "0.875rem",
            backgroundColor: mode === "light" ? "rgba(255,255,255,0.9)" : "rgba(30,41,59,0.9)",
            transition: "all 150ms ease",
            "&:hover fieldset": {
              borderColor: mode === "light" ? "#0369A1" : "#38BDF8",
            },
            "&.Mui-focused fieldset": {
              borderColor: mode === "light" ? "#0369A1" : "#38BDF8",
              borderWidth: 2,
            },
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          background: mode === "light" ? "rgba(255,255,255,0.9)" : "rgba(30,41,59,0.9)",
          backdropFilter: "blur(12px)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)",
          border: `1px solid ${mode === "light" ? "rgba(226,232,240,0.8)" : "rgba(148,163,184,0.15)"}`,
          transition: "box-shadow 150ms ease, transform 150ms ease",
          "&:hover": {
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          fontSize: "0.75rem",
          height: 24,
          borderRadius: 6,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          background: mode === "light" ? "rgba(255,255,255,0.98)" : "rgba(30,41,59,0.98)",
          backdropFilter: "blur(12px)",
          boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          background: mode === "light" ? "#FFFFFF" : "#1E293B",
          backdropFilter: "none",
          boxShadow: "0 8px 32px rgba(0,0,0,0.16)",
          border: `1px solid ${mode === "light" ? "rgba(226,232,240,0.8)" : "rgba(148,163,184,0.2)"}`,
          borderRadius: "12px",
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          background: mode === "light" ? "#FFFFFF" : "#1E293B",
          backdropFilter: "none",
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          background: mode === "light" ? "#FFFFFF" : "#1E293B",
          backdropFilter: "none",
          boxShadow: "0 8px 32px rgba(0,0,0,0.16)",
          border: `1px solid ${mode === "light" ? "rgba(226,232,240,0.8)" : "rgba(148,163,184,0.2)"}`,
          borderRadius: "12px",
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            fontWeight: 600,
            fontSize: "0.75rem",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: mode === "light" ? "#64748B" : "#94A3B8",
            backgroundColor: mode === "light" ? "#F8FAFC" : "#0F172A",
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background-color 150ms ease",
          "&:hover": {
            backgroundColor: mode === "light" ? "rgba(3,105,161,0.04)" : "rgba(56,189,248,0.06)",
            cursor: "pointer",
          },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          margin: "2px 8px",
          padding: "8px 12px",
          transition: "all 150ms ease",
          cursor: "pointer",
          "&.Mui-selected": {
            backgroundColor: mode === "light" ? "rgba(3,105,161,0.12)" : "rgba(56,189,248,0.15)",
            color: mode === "light" ? "#0369A1" : "#38BDF8",
            "& .MuiListItemIcon-root": {
              color: mode === "light" ? "#0369A1" : "#38BDF8",
            },
          },
          "&:hover": {
            backgroundColor: mode === "light" ? "rgba(3,105,161,0.06)" : "rgba(56,189,248,0.08)",
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 6,
          fontSize: "0.75rem",
          fontWeight: 500,
        },
      },
    },
  },
});

export const getTheme = (mode: "light" | "dark") =>
  createTheme(getDesignTokens(mode));

// Backward compatibility
export const theme = getTheme("light");
