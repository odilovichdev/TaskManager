import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Skeleton,
  Tooltip,
  Typography,
} from "@mui/material";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import DoneAllRoundedIcon from "@mui/icons-material/DoneAllRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import TaskRoundedIcon from "@mui/icons-material/TaskRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import CommentRoundedIcon from "@mui/icons-material/CommentRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "../api/hooks/useNotifications";
import { PageHeader } from "../components/common/PageHeader";
import { getSocket, connectSocket } from "../socket/socket";
import { queryClient } from "../api/queryClient";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import type { Notification } from "../types";

dayjs.extend(relativeTime);

const NOTIFICATION_ICONS: Record<string, React.ReactNode> = {
  TASK_ASSIGNED: <TaskRoundedIcon sx={{ fontSize: 18 }} />,
  TASK_STATUS: <TaskRoundedIcon sx={{ fontSize: 18 }} />,
  COMMENT: <CommentRoundedIcon sx={{ fontSize: 18 }} />,
  MENTION: <PeopleRoundedIcon sx={{ fontSize: 18 }} />,
  default: <InfoRoundedIcon sx={{ fontSize: 18 }} />,
};

const NOTIFICATION_COLORS: Record<string, string> = {
  TASK_ASSIGNED: "#0369A1",
  TASK_STATUS: "#7C3AED",
  COMMENT: "#16A34A",
  MENTION: "#D97706",
  default: "#64748B",
};

interface NotificationItemProps {
  notification: Notification;
  onRead: (id: string) => void;
  onClick: (link?: string) => void;
}

const NotificationItem = ({ notification, onRead, onClick }: NotificationItemProps) => {
  const { t } = useTranslation();
  const icon = NOTIFICATION_ICONS[notification.type] || NOTIFICATION_ICONS.default;
  const color = NOTIFICATION_COLORS[notification.type] || NOTIFICATION_COLORS.default;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 2,
        p: 2,
        borderRadius: 2,
        cursor: notification.link ? "pointer" : "default",
        transition: "background 150ms ease",
        bgcolor: notification.isRead ? "transparent" : "rgba(3,105,161,0.04)",
        borderLeft: notification.isRead ? "3px solid transparent" : `3px solid ${color}`,
        "&:hover": { bgcolor: "action.hover" },
      }}
      onClick={() => {
        if (!notification.isRead) onRead(notification.id);
        if (notification.link) onClick(notification.link);
      }}
    >
      {/* Icon */}
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          bgcolor: `${color}15`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: "0.875rem",
            fontWeight: notification.isRead ? 400 : 500,
            color: notification.isRead ? "text.secondary" : "text.primary",
            lineHeight: 1.5,
          }}
        >
          {notification.message}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
          <Typography sx={{ fontSize: "0.75rem", color: "text.disabled" }}>
            {dayjs(notification.createdAt).fromNow()}
          </Typography>
          {!notification.isRead && (
            <Chip
              label="New"
              size="small"
              sx={{
                height: 16,
                fontSize: "0.6rem",
                fontWeight: 700,
                bgcolor: `${color}15`,
                color,
                borderRadius: "4px",
              }}
            />
          )}
        </Box>
      </Box>

      {/* Mark read button */}
      {!notification.isRead && (
        <Tooltip title={t("notifications.markRead")}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onRead(notification.id);
            }}
            sx={{
              cursor: "pointer",
              color: "text.disabled",
              flexShrink: 0,
              "&:hover": { color: "success.main" },
            }}
          >
            <CheckRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
};

const NotificationsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: notifResponse, isLoading } = useNotifications();
  const notifications = notifResponse?.data || [];
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unreadCount = notifResponse?.meta?.unreadCount || 0;

  // Real-time notifications via Socket.io
  useEffect(() => {
    connectSocket();
    const socket = getSocket();

    const handleNew = () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };

    socket.on("notification:new", handleNew);

    return () => {
      socket.off("notification:new", handleNew);
    };
  }, []);

  const handleNotificationClick = (link?: string) => {
    if (link) navigate(link);
  };

  return (
    <Box>
      <PageHeader
        title={t("notifications.title")}
        subtitle={unreadCount > 0 ? t("notifications.unreadNotifications", { count: unreadCount }) : t("notifications.allCaughtUp")}
        action={
          unreadCount > 0 ? (
            <Button
              variant="outlined"
              startIcon={<DoneAllRoundedIcon />}
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              sx={{ cursor: "pointer" }}
            >
              {t("notifications.markAllRead")}
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent sx={{ p: 0 }}>
          {isLoading ? (
            <Box sx={{ p: 2 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Box key={i} sx={{ display: "flex", gap: 2, mb: 2 }}>
                  <Skeleton variant="circular" width={36} height={36} />
                  <Box sx={{ flex: 1 }}>
                    <Skeleton width="80%" height={18} sx={{ mb: 0.5 }} />
                    <Skeleton width="30%" height={14} />
                  </Box>
                </Box>
              ))}
            </Box>
          ) : notifications && notifications.length > 0 ? (
            <Box sx={{ p: 1 }}>
              {notifications.map((notification: Notification, index: number) => (
                <Box key={notification.id}>
                  <NotificationItem
                    notification={notification}
                    onRead={(id) => markRead.mutate(id)}
                    onClick={handleNotificationClick}
                  />
                  {index < notifications.length - 1 && (
                    <Divider sx={{ mx: 2 }} />
                  )}
                </Box>
              ))}
            </Box>
          ) : (
            <Box sx={{ textAlign: "center", py: 8 }}>
              <NotificationsNoneRoundedIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
              <Typography variant="h4" sx={{ color: "text.secondary", mb: 1 }}>
                {t("notifications.noNotifications")}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {t("notifications.noNotificationsDesc")}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default NotificationsPage;
