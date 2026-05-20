import { useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Skeleton,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import LabelRoundedIcon from "@mui/icons-material/LabelRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import AccountCircleRoundedIcon from "@mui/icons-material/AccountCircleRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import { useTranslation } from "react-i18next";
import { useUser } from "../../stores/authStore";
import { useGetMe, useLogout } from "../../api/hooks/useAuth";
import { useUnreadCount } from "../../api/hooks/useNotifications";
import { useThemeStore, useThemeMode } from "../../stores/themeStore";
import LanguageSwitcher from "../common/LanguageSwitcher";
import { useNotificationListener } from "../../hooks/useNotificationListener";
import { ProfileDialog } from "../common/ProfileDialog";

const SIDEBAR_EXPANDED = 240;
const SIDEBAR_COLLAPSED = 64;
const HEADER_HEIGHT = 64;

const NAV_ITEMS = [
  { labelKey: "nav.dashboard", path: "/dashboard", icon: <DashboardRoundedIcon /> },
  { labelKey: "nav.projects", path: "/projects", icon: <FolderRoundedIcon /> },
  { labelKey: "nav.users", path: "/users", icon: <PeopleRoundedIcon /> },
  { labelKey: "nav.roles", path: "/roles", icon: <AdminPanelSettingsRoundedIcon /> },
  { labelKey: "nav.labels", path: "/labels", icon: <LabelRoundedIcon /> },
  { labelKey: "nav.notifications", path: "/notifications", icon: <NotificationsRoundedIcon /> },
];

export const AppLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const { t } = useTranslation();
  const user = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogout();
  const unreadCount = useUnreadCount();
  const { toggleMode } = useThemeStore();
  useNotificationListener();
  // Refresh user from server on mount — catches role/permission changes
  // that happened while the persisted session was offline.
  useGetMe();
  const themeMode = useThemeMode();

  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;

  const handleUserMenuOpen = (e: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(e.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleUserMenuClose();
    logout.mutate();
  };

  const getPageTitle = () => {
    const item = NAV_ITEMS.find((n) => location.pathname.startsWith(n.path));
    return item ? t(item.labelKey) : "TaskFlow";
  };

  const sidebarContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
        backdropFilter: "blur(12px)",
        borderRight: "1px solid",
        borderColor: "divider",
      }}
    >
      {/* Logo */}
      <Box
        sx={{
          height: HEADER_HEIGHT,
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          px: collapsed ? 0 : 2,
          gap: 1.5,
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        {!collapsed && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 2,
                background: "linear-gradient(135deg, #0369A1 0%, #0F172A 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: "0.875rem" }}>TF</Typography>
            </Box>
            <Typography
              sx={{
                fontWeight: 700,
                fontSize: "1.125rem",
                color: "text.primary",
                letterSpacing: "-0.02em",
              }}
            >
              TaskFlow
            </Typography>
          </Box>
        )}
        <IconButton
          size="small"
          onClick={() => setCollapsed((c) => !c)}
          sx={{ cursor: "pointer", color: "text.secondary" }}
        >
          {collapsed ? <MenuRoundedIcon fontSize="small" /> : <ChevronLeftRoundedIcon fontSize="small" />}
        </IconButton>
      </Box>

      {/* Nav items */}
      <List sx={{ flex: 1, pt: 1, px: 0 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Tooltip key={item.path} title={collapsed ? t(item.labelKey) : ""} placement="right">
              <ListItemButton
                selected={isActive}
                onClick={() => navigate(item.path)}
                sx={{
                  mx: 1,
                  mb: 0.5,
                  borderRadius: 2,
                  minHeight: 44,
                  justifyContent: collapsed ? "center" : "flex-start",
                  px: collapsed ? 1 : 1.5,
                  cursor: "pointer",
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: collapsed ? 0 : 36,
                    color: isActive ? "primary.main" : "text.secondary",
                    transition: "color 150ms ease",
                  }}
                >
                  {item.path === "/notifications" ? (
                    <Badge badgeContent={item.path === "/notifications" ? unreadCount : 0} color="error" max={9}>
                      {item.icon}
                    </Badge>
                  ) : (
                    item.icon
                  )}
                </ListItemIcon>
                {!collapsed && (
                  <ListItemText
                    primary={t(item.labelKey)}
                    slotProps={{
                      primary: {
                        sx: {
                          fontWeight: isActive ? 600 : 500,
                          fontSize: "0.875rem",
                          color: isActive ? "primary.main" : "text.primary",
                        },
                      },
                    }}
                  />
                )}
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>

      {/* User info at bottom */}
      <Divider sx={{ opacity: 0.6 }} />
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          cursor: "pointer",
          transition: "background 150ms ease",
          "&:hover": { bgcolor: "action.hover" },
        }}
        onClick={handleUserMenuOpen}
      >
        {user ? (
          <Avatar
            sx={{
              width: 32,
              height: 32,
              fontSize: "0.75rem",
              fontWeight: 700,
              bgcolor: "#0369A1",
              flexShrink: 0,
            }}
          >
            {user.fullName?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
          </Avatar>
        ) : (
          <Skeleton variant="circular" width={32} height={32} />
        )}
        {!collapsed && (
          <Box sx={{ overflow: "hidden", flex: 1 }}>
            {user ? (
              <>
                <Typography
                  sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "text.primary", lineHeight: 1.2 }}
                  noWrap
                >
                  {user.fullName || user.email}
                </Typography>
                <Typography sx={{ fontSize: "0.6875rem", color: "text.secondary", lineHeight: 1.2 }} noWrap>
                  {user.role?.name || "User"}
                </Typography>
              </>
            ) : (
              <>
                <Skeleton width={100} height={14} />
                <Skeleton width={60} height={12} />
              </>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      {/* Sidebar Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          width: sidebarWidth,
          flexShrink: 0,
          transition: "width 200ms ease",
          "& .MuiDrawer-paper": {
            width: sidebarWidth,
            overflow: "hidden",
            transition: "width 200ms ease",
            border: "none",
          },
        }}
      >
        {sidebarContent}
      </Drawer>

      {/* Main content */}
      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            height: HEADER_HEIGHT,
            bgcolor: "background.paper",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid",
            borderColor: "divider",
            color: "text.primary",
          }}
        >
          <Toolbar sx={{ height: HEADER_HEIGHT, minHeight: `${HEADER_HEIGHT}px !important`, justifyContent: "flex-end" }}>
            {/* Language switcher */}
            <LanguageSwitcher />

            {/* Dark/Light mode toggle */}
            <Tooltip title={themeMode === "light" ? "Dark mode" : "Light mode"}>
              <IconButton onClick={toggleMode} size="small" sx={{ cursor: "pointer", mr: 0.5 }}>
                {themeMode === "dark"
                  ? <LightModeRoundedIcon fontSize="small" sx={{ color: "text.secondary" }} />
                  : <DarkModeRoundedIcon fontSize="small" sx={{ color: "text.secondary" }} />
                }
              </IconButton>
            </Tooltip>

            {/* Notification bell */}
            <Tooltip title={t("nav.notifications")}>
              <IconButton
                sx={{ cursor: "pointer", mr: 1 }}
                onClick={() => navigate("/notifications")}
              >
                <Badge badgeContent={unreadCount} color="error" max={9}>
                  <NotificationsRoundedIcon sx={{ color: "text.secondary" }} />
                </Badge>
              </IconButton>
            </Tooltip>

            {/* User avatar */}
            <Tooltip title={t("nav.profile")}>
              <IconButton onClick={handleUserMenuOpen} sx={{ cursor: "pointer", p: 0.5 }}>
                <Avatar
                  sx={{
                    width: 36,
                    height: 36,
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    bgcolor: "#0369A1",
                  }}
                >
                  {user?.fullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "?"}
                </Avatar>
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>

        {/* Page content */}
        <Box
          component="main"
          sx={{
            flex: 1,
            p: 3,
            overflow: "auto",
            bgcolor: "background.default",
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {/* User dropdown menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleUserMenuClose}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              minWidth: 180,
              borderRadius: 2,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              border: "1px solid",
              borderColor: "divider",
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", color: "text.primary" }}>
            {user?.fullName || "User"}
          </Typography>
          <Typography sx={{ fontSize: "0.75rem", color: "text.secondary" }}>{user?.email}</Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            handleUserMenuClose();
            setProfileOpen(true);
          }}
          sx={{ gap: 1.5, py: 1.5, cursor: "pointer" }}
        >
          <AccountCircleRoundedIcon fontSize="small" sx={{ color: "text.secondary" }} />
          <Typography variant="body1">{t("nav.profile")}</Typography>
        </MenuItem>
        <MenuItem
          onClick={handleLogout}
          sx={{ gap: 1.5, py: 1.5, color: "#DC2626", cursor: "pointer" }}
        >
          <LogoutRoundedIcon fontSize="small" />
          <Typography variant="body1">{t("auth.logout")}</Typography>
        </MenuItem>
      </Menu>

      {/* Profile Dialog (edit own email + password) */}
      <ProfileDialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </Box>
  );
};
