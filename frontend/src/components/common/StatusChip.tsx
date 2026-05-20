import { Chip } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { TaskStatus, Priority } from "../../types";

const STATUS_COLORS: Record<TaskStatus, { color: string; bg: string }> = {
  BACKLOG:     { color: "#64748B", bg: "#F1F5F9" },
  TODO:        { color: "#1D4ED8", bg: "#DBEAFE" },
  IN_PROGRESS: { color: "#92400E", bg: "#FEF3C7" },
  REVIEW:      { color: "#5B21B6", bg: "#EDE9FE" },
  DONE:        { color: "#065F46", bg: "#D1FAE5" },
  CANCELLED:   { color: "#991B1B", bg: "#FEE2E2" },
};

const PRIORITY_COLORS: Record<Priority, { color: string; bg: string }> = {
  LOW:    { color: "#64748B", bg: "#F1F5F9" },
  MEDIUM: { color: "#1D4ED8", bg: "#DBEAFE" },
  HIGH:   { color: "#92400E", bg: "#FEF3C7" },
  URGENT: { color: "#991B1B", bg: "#FEE2E2" },
};

const chipSx = {
  fontWeight: 600,
  fontSize: "0.7rem",
  height: 22,
  borderRadius: "6px",
  cursor: "default",
};

interface StatusChipProps {
  status: TaskStatus;
  size?: "small" | "medium";
}

export const StatusChip = ({ status, size = "small" }: StatusChipProps) => {
  const { t } = useTranslation();
  const { color, bg } = STATUS_COLORS[status];
  return (
    <Chip
      label={t(`tasks.status.${status}`)}
      size={size}
      sx={{ ...chipSx, color, backgroundColor: bg }}
    />
  );
};

interface PriorityChipProps {
  priority: Priority;
  size?: "small" | "medium";
}

export const PriorityChip = ({ priority, size = "small" }: PriorityChipProps) => {
  const { t } = useTranslation();
  const { color, bg } = PRIORITY_COLORS[priority];
  return (
    <Chip
      label={t(`tasks.priority.${priority}`)}
      size={size}
      sx={{ ...chipSx, color, backgroundColor: bg }}
    />
  );
};
