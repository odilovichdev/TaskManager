import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import { useTranslation } from "react-i18next";
import { useUser } from "../../stores/authStore";
import { useChangePassword, useUpdateMe } from "../../api/hooks/useAuth";

interface ProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

const profileSchema = z.object({
  fullName: z.string().min(1, "Required").max(120),
  email: z.string().email("Invalid email"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Required"),
    newPassword: z.string().min(6, "At least 6 characters"),
    confirmPassword: z.string().min(6, "At least 6 characters"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must differ from current",
    path: ["newPassword"],
  });

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export const ProfileDialog = ({ open, onClose }: ProfileDialogProps) => {
  const { t } = useTranslation();
  const user = useUser();
  const [tab, setTab] = useState(0);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const updateMe = useUpdateMe();
  const changePassword = useChangePassword();

  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors, isDirty: profileDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: "", email: "" },
  });

  const {
    register: regPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  // Load current user values when dialog opens or user changes
  useEffect(() => {
    if (open && user) {
      resetProfile({
        fullName: user.fullName ?? "",
        email: user.email,
      });
    }
  }, [open, user, resetProfile]);

  // Reset form state when dialog closes
  const handleClose = () => {
    onClose();
    setTab(0);
    resetPassword();
    setShowCurrent(false);
    setShowNew(false);
  };

  const onSaveProfile = (data: ProfileForm) => {
    const payload: { fullName?: string; email?: string } = {};
    if (data.fullName !== user?.fullName) payload.fullName = data.fullName;
    if (data.email !== user?.email) payload.email = data.email;
    if (Object.keys(payload).length === 0) {
      handleClose();
      return;
    }
    updateMe.mutate(payload, {
      onSuccess: () => handleClose(),
    });
  };

  const onChangePassword = (data: PasswordForm) => {
    changePassword.mutate(
      {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      },
      {
        onSuccess: () => {
          resetPassword();
          setTab(0);
        },
      },
    );
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, pb: 0 }}>
        {t("nav.profile")}
      </DialogTitle>

      {/* Header card */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, px: 3, pt: 2 }}>
        <Avatar
          sx={{
            width: 56,
            height: 56,
            bgcolor: "#0369A1",
            fontSize: "1.5rem",
            fontWeight: 700,
          }}
        >
          {user?.fullName?.charAt(0).toUpperCase() ||
            user?.email?.charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flex: 1, overflow: "hidden" }}>
          <Typography sx={{ fontWeight: 700, fontSize: "1rem" }} noWrap>
            {user?.fullName || user?.email}
          </Typography>
          <Typography
            sx={{ color: "text.secondary", fontSize: "0.8125rem" }}
            noWrap
          >
            {user?.email}
          </Typography>
          {user?.role?.name && (
            <Chip
              label={user.role.name}
              size="small"
              sx={{
                mt: 0.5,
                bgcolor: "#0369A115",
                color: "#0369A1",
                height: 22,
                fontSize: "0.6875rem",
                fontWeight: 600,
              }}
            />
          )}
        </Box>
      </Box>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mt: 2, px: 3, borderBottom: "1px solid", borderColor: "divider" }}
      >
        <Tab label={t("profile.details") ?? "Details"} sx={{ cursor: "pointer" }} />
        <Tab
          label={t("profile.password") ?? "Password"}
          sx={{ cursor: "pointer" }}
        />
      </Tabs>

      <DialogContent sx={{ pt: 3 }}>
        {tab === 0 && (
          <Box
            component="form"
            id="profile-form"
            onSubmit={handleProfileSubmit(onSaveProfile)}
            noValidate
            sx={{ display: "flex", flexDirection: "column", gap: 2 }}
          >
            <TextField
              {...regProfile("fullName")}
              label={t("users.fullName") ?? "Full name"}
              fullWidth
              error={!!profileErrors.fullName}
              helperText={profileErrors.fullName?.message}
              sx={{ "& .MuiOutlinedInput-root": { height: 48 } }}
            />
            <TextField
              {...regProfile("email")}
              label="Email"
              type="email"
              fullWidth
              error={!!profileErrors.email}
              helperText={profileErrors.email?.message}
              sx={{ "& .MuiOutlinedInput-root": { height: 48 } }}
            />
          </Box>
        )}

        {tab === 1 && (
          <Box
            component="form"
            id="password-form"
            onSubmit={handlePasswordSubmit(onChangePassword)}
            noValidate
            sx={{ display: "flex", flexDirection: "column", gap: 2 }}
          >
            <TextField
              {...regPassword("currentPassword")}
              label={t("profile.currentPassword") ?? "Current password"}
              type={showCurrent ? "text" : "password"}
              fullWidth
              autoComplete="current-password"
              error={!!passwordErrors.currentPassword}
              helperText={passwordErrors.currentPassword?.message}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowCurrent((s) => !s)}
                        sx={{ cursor: "pointer" }}
                      >
                        {showCurrent ? (
                          <VisibilityOffRoundedIcon fontSize="small" />
                        ) : (
                          <VisibilityRoundedIcon fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ "& .MuiOutlinedInput-root": { height: 48 } }}
            />
            <TextField
              {...regPassword("newPassword")}
              label={t("profile.newPassword") ?? "New password"}
              type={showNew ? "text" : "password"}
              fullWidth
              autoComplete="new-password"
              error={!!passwordErrors.newPassword}
              helperText={passwordErrors.newPassword?.message}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowNew((s) => !s)}
                        sx={{ cursor: "pointer" }}
                      >
                        {showNew ? (
                          <VisibilityOffRoundedIcon fontSize="small" />
                        ) : (
                          <VisibilityRoundedIcon fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ "& .MuiOutlinedInput-root": { height: 48 } }}
            />
            <TextField
              {...regPassword("confirmPassword")}
              label={t("profile.confirmPassword") ?? "Confirm new password"}
              type={showNew ? "text" : "password"}
              fullWidth
              autoComplete="new-password"
              error={!!passwordErrors.confirmPassword}
              helperText={passwordErrors.confirmPassword?.message}
              sx={{ "& .MuiOutlinedInput-root": { height: 48 } }}
            />
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={handleClose}
          variant="outlined"
          sx={{ cursor: "pointer" }}
        >
          {t("common.cancel") ?? "Cancel"}
        </Button>
        {tab === 0 ? (
          <Button
            type="submit"
            form="profile-form"
            variant="contained"
            disabled={updateMe.isPending || !profileDirty}
            sx={{ cursor: "pointer" }}
          >
            {updateMe.isPending ? (
              <CircularProgress size={18} sx={{ color: "#fff" }} />
            ) : (
              (t("common.save") ?? "Save")
            )}
          </Button>
        ) : (
          <Button
            type="submit"
            form="password-form"
            variant="contained"
            disabled={changePassword.isPending}
            sx={{ cursor: "pointer" }}
          >
            {changePassword.isPending ? (
              <CircularProgress size={18} sx={{ color: "#fff" }} />
            ) : (
              (t("profile.changePassword") ?? "Change password")
            )}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ProfileDialog;
