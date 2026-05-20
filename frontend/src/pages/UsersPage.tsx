import { useState } from "react";
import { useTranslation } from "react-i18next";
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
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser } from "../api/hooks/useUsers";
import { useRoles } from "../api/hooks/useRoles";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { PageHeader } from "../components/common/PageHeader";
import { usePermissions } from "../hooks/usePermissions";
import type { User } from "../types";

const createSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().optional(),
  roleId: z.string().min(1, "Role is required"),
});

const editSchema = z.object({
  fullName: z.string().optional(),
  email: z.string().email("Invalid email").optional(),
  roleId: z.string().optional(),
  isActive: z.boolean().optional(),
});

type CreateForm = z.infer<typeof createSchema>;
type EditForm = z.infer<typeof editSchema>;

const UsersPage = () => {
  const { t } = useTranslation();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [roleFilter, setRoleFilter] = useState("");

  const { data: users, isLoading } = useUsers();
  const { data: roles } = useRoles();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const { can } = usePermissions();

  const {
    register: registerCreate,
    handleSubmit: handleCreateSubmit,
    reset: resetCreate,
    formState: { errors: createErrors },
  } = useForm<CreateForm>({ resolver: zodResolver(createSchema) });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    setValue: setEditValue,
    formState: { errors: editErrors },
  } = useForm<EditForm>({ resolver: zodResolver(editSchema) });

  const handleCreate = (data: CreateForm) => {
    createUser.mutate({
      email: data.email!,
      password: data.password!,
      fullName: data.fullName,
      roleId: data.roleId!,
    }, {
      onSuccess: () => { setCreateOpen(false); resetCreate(); },
    });
  };

  const handleEdit = (data: EditForm) => {
    if (editTarget) {
      updateUser.mutate({ id: editTarget.id, ...data }, {
        onSuccess: () => { setEditTarget(null); resetEdit(); },
      });
    }
  };

  const openEdit = (user: User) => {
    setEditTarget(user);
    setEditValue("fullName", user.fullName || "");
    setEditValue("email", user.email);
    setEditValue("roleId", user.role?.id || "");
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteUser.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
    }
  };

  const filteredUsers = (users || []).filter((u) =>
    roleFilter ? u.role?.id === roleFilter : true
  );

  return (
    <Box>
      <PageHeader
        title={t("users.title")}
        subtitle={t("users.subtitle")}
        action={
          <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  <FilterListRoundedIcon fontSize="small" /> {t("users.filterByRole")}
                </Box>
              </InputLabel>
              <Select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                label={t("users.filterByRole")}
                sx={{ height: 40 }}
              >
                <MenuItem value="" sx={{ cursor: "pointer" }}>{t("users.allRoles")}</MenuItem>
                {(roles || []).map((r) => (
                  <MenuItem key={r.id} value={r.id} sx={{ cursor: "pointer" }}>
                    {r.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {can("user:create") && (
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon />}
                onClick={() => setCreateOpen(true)}
                sx={{ cursor: "pointer" }}
              >
                {t("users.newUser")}
              </Button>
            )}
          </Box>
        }
      />

      <Box
        sx={{
          bgcolor: "background.paper",
          borderRadius: 3,
          border: "1px solid rgba(226,232,240,0.8)",
          overflow: "hidden",
        }}
      >
        {isLoading ? (
          <Box sx={{ p: 2 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} height={52} sx={{ mb: 0.5, borderRadius: 1 }} />
            ))}
          </Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t("users.user")}</TableCell>
                <TableCell>{t("common.email")}</TableCell>
                <TableCell>{t("users.role")}</TableCell>
                <TableCell>{t("common.status")}</TableCell>
                {(can("user:update") || can("user:delete")) && (
                  <TableCell align="right">{t("users.actions")}</TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography color="text.secondary" sx={{ py: 4 }}>
                      {t("users.noUsers")}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id} hover sx={{ cursor: "default" }}>
                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Avatar
                          src={user.avatar}
                          sx={{ width: 36, height: 36, bgcolor: "#0369A1", fontSize: "0.875rem", fontWeight: 700 }}
                        >
                          {user.fullName?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
                        </Avatar>
                        <Typography sx={{ fontWeight: 500, fontSize: "0.875rem", color: "text.primary" }}>
                          {user.fullName || "—"}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: "0.875rem", color: "text.secondary" }}>{user.email}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={user.role?.name || "—"}
                        size="small"
                        sx={{
                          height: 24,
                          fontSize: "0.75rem",
                          fontWeight: 500,
                          bgcolor: "rgba(3,105,161,0.1)",
                          color: "#0369A1",
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={user.isActive ? t("users.active") : t("users.inactive")}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          color: user.isActive ? "#16A34A" : "#64748B",
                          bgcolor: user.isActive ? "rgba(22,163,74,0.1)" : "#F1F5F9",
                        }}
                      />
                    </TableCell>
                    {(can("user:update") || can("user:delete")) && (
                      <TableCell align="right">
                        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
                          {can("user:update") && (
                            <Tooltip title={t("users.editUser")}>
                              <IconButton
                                size="small"
                                onClick={() => openEdit(user)}
                                sx={{ cursor: "pointer", color: "#64748B", "&:hover": { color: "#0369A1" } }}
                              >
                                <EditRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {can("user:delete") && (
                            <Tooltip title={t("users.deleteUser")}>
                              <IconButton
                                size="small"
                                onClick={() => setDeleteTarget(user)}
                                sx={{ cursor: "pointer", color: "#64748B", "&:hover": { color: "#DC2626" } }}
                              >
                                <DeleteRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Box>

      {/* Create user dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("users.newUser")}</DialogTitle>
        <DialogContent>
          <Box component="form" id="create-user-form" onSubmit={handleCreateSubmit(handleCreate)} noValidate>
            <TextField
              {...registerCreate("fullName")}
              label={t("users.fullName")}
              fullWidth
              sx={{ mt: 1, mb: 2 }}
            />
            <TextField
              {...registerCreate("email")}
              label="Email Address"
              type="email"
              fullWidth
              error={!!createErrors.email}
              helperText={createErrors.email?.message}
              sx={{ mb: 2 }}
            />
            <TextField
              {...registerCreate("password")}
              label="Password"
              type="password"
              fullWidth
              error={!!createErrors.password}
              helperText={createErrors.password?.message}
              sx={{ mb: 2 }}
            />
            <FormControl fullWidth error={!!createErrors.roleId}>
              <InputLabel>{t("users.role")} *</InputLabel>
              <Select
                {...registerCreate("roleId")}
                label={`${t("users.role")} *`}
                defaultValue=""
                sx={{ height: 48 }}
              >
                {(roles || []).map((r) => (
                  <MenuItem key={r.id} value={r.id} sx={{ cursor: "pointer" }}>
                    {r.name}
                  </MenuItem>
                ))}
              </Select>
              {createErrors.roleId && (
                <Typography sx={{ fontSize: "0.75rem", color: "#DC2626", mt: 0.5, ml: 1.75 }}>
                  {createErrors.roleId.message}
                </Typography>
              )}
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="outlined" onClick={() => { setCreateOpen(false); resetCreate(); }} sx={{ cursor: "pointer" }}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-user-form"
            variant="contained"
            disabled={createUser.isPending}
            sx={{ cursor: "pointer" }}
          >
            {createUser.isPending ? <CircularProgress size={18} /> : t("common.create")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit user dialog */}
      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("users.editUser")}</DialogTitle>
        <DialogContent>
          <Box component="form" id="edit-user-form" onSubmit={handleEditSubmit(handleEdit)} noValidate>
            <TextField
              {...registerEdit("fullName")}
              label={t("users.fullName")}
              fullWidth
              sx={{ mt: 1, mb: 2 }}
            />
            <TextField
              {...registerEdit("email")}
              label="Email Address"
              type="email"
              fullWidth
              error={!!editErrors.email}
              helperText={editErrors.email?.message}
              sx={{ mb: 2 }}
            />
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>{t("users.role")}</InputLabel>
              <Select
                {...registerEdit("roleId")}
                label={t("users.role")}
                defaultValue={editTarget?.role?.id || ""}
                sx={{ height: 48 }}
              >
                {(roles || []).map((r) => (
                  <MenuItem key={r.id} value={r.id} sx={{ cursor: "pointer" }}>
                    {r.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="outlined" onClick={() => { setEditTarget(null); resetEdit(); }} sx={{ cursor: "pointer" }}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="edit-user-form"
            variant="contained"
            disabled={updateUser.isPending}
            sx={{ cursor: "pointer" }}
          >
            {updateUser.isPending ? <CircularProgress size={18} /> : t("common.save")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t("users.deleteUser")}
        message={t("users.deleteConfirm", { name: deleteTarget?.fullName || deleteTarget?.email || "" })}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        loading={deleteUser.isPending}
      />
    </Box>
  );
};

export default UsersPage;
