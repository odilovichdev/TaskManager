import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import { useRoles, useCreateRole, useUpdateRole, useDeleteRole } from "../api/hooks/useRoles";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { PageHeader } from "../components/common/PageHeader";
import { usePermissions } from "../hooks/usePermissions";
import type { Role } from "../types";

const PERMISSION_GROUPS = [
  {
    label: "Projects",
    permissions: ["project:create", "project:read", "project:update", "project:delete"],
  },
  {
    label: "Tasks",
    permissions: ["task:create", "task:read", "task:update", "task:delete", "task:assign"],
  },
  {
    label: "Subtasks",
    permissions: ["subtask:create", "subtask:update", "subtask:delete"],
  },
  {
    label: "Users",
    permissions: ["user:create", "user:read", "user:update", "user:delete"],
  },
  {
    label: "Roles",
    permissions: ["role:create", "role:read", "role:update", "role:delete"],
  },
  {
    label: "Labels",
    permissions: ["label:create", "label:update", "label:delete"],
  },
  {
    label: "Comments",
    permissions: ["comment:create", "comment:delete"],
  },
  {
    label: "Attachments",
    permissions: ["attachment:upload", "attachment:delete"],
  },
];

const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.permissions);

const schema = z.object({
  name: z.string().min(1, "Role name is required"),
  description: z.string().optional(),
  permissions: z.array(z.string()),
});

type RoleForm = z.infer<typeof schema>;

const RoleCard = ({
  role,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
}: {
  role: Role;
  onEdit: (role: Role) => void;
  onDelete: (role: Role) => void;
  canEdit: boolean;
  canDelete: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 3 }}>
        {/* Header */}
        <Box
          sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 1.5 }}
        >
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography sx={{ fontWeight: 700, fontSize: "1rem", color: "text.primary" }}>
                {role.name}
              </Typography>
              {role.isDefault && (
                <Tooltip title={t("roles.defaultRoleTooltip")}>
                  <LockRoundedIcon sx={{ fontSize: 14, color: "text.disabled" }} />
                </Tooltip>
              )}
            </Box>
            {role.description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {role.description}
              </Typography>
            )}
          </Box>
          {!role.isDefault && (
            <Box sx={{ display: "flex", gap: 0.5, flexShrink: 0 }}>
              {canEdit && (
                <Tooltip title={t("roles.editRole")}>
                  <Box
                    onClick={() => onEdit(role)}
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: "text.disabled",
                      transition: "all 150ms ease",
                      "&:hover": { color: "primary.main", bgcolor: "action.hover" },
                    }}
                  >
                    <EditRoundedIcon fontSize="small" />
                  </Box>
                </Tooltip>
              )}
              {canDelete && (
                <Tooltip title={t("roles.deleteRole")}>
                  <Box
                    onClick={() => onDelete(role)}
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: "text.disabled",
                      transition: "all 150ms ease",
                      "&:hover": { color: "error.main", bgcolor: "action.hover" },
                    }}
                  >
                    <DeleteRoundedIcon fontSize="small" />
                  </Box>
                </Tooltip>
              )}
            </Box>
          )}
        </Box>

        {/* User count */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 2 }}>
          <PeopleRoundedIcon sx={{ fontSize: 14, color: "text.disabled" }} />
          <Typography sx={{ fontSize: "0.75rem", color: "text.secondary" }}>
            {role._count?.users || 0} {t("roles.usersCount")}
          </Typography>
        </Box>

        {/* Permissions */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
          {role.permissions.slice(0, 8).map((p) => {
            const [resource, action] = p.split(":");
            const resourceLabel = t(`roles.categories.${resource}s`, { defaultValue: resource });
            const actionLabel = t(`roles.actions.${action}`, { defaultValue: action });
            return (
              <Chip
                key={p}
                label={`${resourceLabel}: ${actionLabel}`}
                size="small"
                sx={{
                  height: 20,
                  fontSize: "0.65rem",
                  fontWeight: 500,
                  bgcolor: "action.hover",
                  color: "primary.main",
                  borderRadius: "4px",
                }}
              />
            );
          })}
          {role.permissions.length > 8 && (
            <Chip
              label={t("roles.moreCount", { count: role.permissions.length - 8 })}
              size="small"
              sx={{
                height: 20,
                fontSize: "0.65rem",
                bgcolor: "action.hover",
                color: "text.secondary",
                borderRadius: "4px",
              }}
            />
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

const PermissionsEditor = ({
  value,
  onChange,
}: {
  value: string[];
  onChange: (perms: string[]) => void;
}) => {
  const { t } = useTranslation();
  const togglePerm = (perm: string) => {
    if (value.includes(perm)) {
      onChange(value.filter((p) => p !== perm));
    } else {
      onChange([...value, perm]);
    }
  };

  const toggleGroup = (perms: string[]) => {
    const allSelected = perms.every((p) => value.includes(p));
    if (allSelected) {
      onChange(value.filter((p) => !perms.includes(p)));
    } else {
      const newPerms = [...value];
      perms.forEach((p) => { if (!newPerms.includes(p)) newPerms.push(p); });
      onChange(newPerms);
    }
  };

  return (
    <Box>
      {PERMISSION_GROUPS.map((group) => {
        const allSelected = group.permissions.every((p) => value.includes(p));
        const someSelected = group.permissions.some((p) => value.includes(p));

        return (
          <Box key={group.label} sx={{ mb: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected && !allSelected}
                  onChange={() => toggleGroup(group.permissions)}
                  sx={{ cursor: "pointer" }}
                />
              }
              label={
                <Typography sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "text.secondary" }}>
                  {t(`roles.categories.${group.label.toLowerCase()}`)}
                </Typography>
              }
            />
            <Box sx={{ ml: 4, display: "flex", flexWrap: "wrap", gap: 0.5 }}>
              {group.permissions.map((perm) => (
                <FormControlLabel
                  key={perm}
                  control={
                    <Checkbox
                      checked={value.includes(perm)}
                      onChange={() => togglePerm(perm)}
                      size="small"
                      sx={{ cursor: "pointer", py: 0.25 }}
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>
                      {t(`roles.actions.${perm.split(":")[1]}`, { defaultValue: perm.split(":")[1] })}
                    </Typography>
                  }
                />
              ))}
            </Box>
            <Divider sx={{ mt: 1 }} />
          </Box>
        );
      })}
    </Box>
  );
};

const RolesPage = () => {
  const { t } = useTranslation();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);

  const { data: roles, isLoading } = useRoles();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();
  const { can } = usePermissions();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<RoleForm>({
    resolver: zodResolver(schema),
    defaultValues: { permissions: [] },
  });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    control: editControl,
    reset: resetEdit,
    setValue: setEditValue,
    formState: { errors: editErrors },
  } = useForm<RoleForm>({
    resolver: zodResolver(schema),
    defaultValues: { permissions: [] },
  });

  const handleCreate = (data: RoleForm) => {
    createRole.mutate(
      { name: data.name!, permissions: data.permissions ?? [], description: data.description },
      { onSuccess: () => { setCreateOpen(false); reset(); } }
    );
  };

  const handleEdit = (data: RoleForm) => {
    if (editTarget) {
      updateRole.mutate(
        { id: editTarget.id, name: data.name!, permissions: data.permissions ?? [], description: data.description },
        { onSuccess: () => { setEditTarget(null); resetEdit(); } }
      );
    }
  };

  const openEdit = (role: Role) => {
    setEditTarget(role);
    setEditValue("name", role.name);
    setEditValue("description", role.description || "");
    setEditValue("permissions", role.permissions);
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteRole.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
    }
  };

  return (
    <Box>
      <PageHeader
        title={t("roles.title")}
        subtitle={t("roles.subtitle")}
        action={
          can("role:create") ? (
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{ cursor: "pointer" }}
            >
              {t("roles.newRole")}
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <Grid container spacing={2}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
              <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 3 }} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Grid container spacing={2}>
          {(roles || []).map((role) => (
            <Grid key={role.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <RoleCard
                role={role}
                onEdit={openEdit}
                onDelete={setDeleteTarget}
                canEdit={can("role:update")}
                canDelete={can("role:delete")}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create role dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("roles.newRole")}</DialogTitle>
        <DialogContent sx={{ maxHeight: 500, overflowY: "auto" }}>
          <Box component="form" id="create-role-form" onSubmit={handleSubmit(handleCreate)} noValidate>
            <TextField
              {...register("name")}
              label={t("roles.roleName")}
              fullWidth
              error={!!errors.name}
              helperText={errors.name?.message}
              sx={{ mt: 1, mb: 2 }}
            />
            <TextField
              {...register("description")}
              label={t("common.description")}
              fullWidth
              multiline
              rows={2}
              sx={{ mb: 2, "& .MuiOutlinedInput-root": { height: "auto" } }}
            />
            <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", mb: 1.5, color: "text.secondary" }}>
              {t("roles.permissions")}
            </Typography>
            <Controller
              name="permissions"
              control={control}
              render={({ field }) => (
                <PermissionsEditor value={field.value} onChange={field.onChange} />
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="outlined" onClick={() => { setCreateOpen(false); reset(); }} sx={{ cursor: "pointer" }}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-role-form"
            variant="contained"
            disabled={createRole.isPending}
            sx={{ cursor: "pointer" }}
          >
            {createRole.isPending ? <CircularProgress size={18} /> : t("common.create")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit role dialog */}
      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("roles.editRole")}: {editTarget?.name}</DialogTitle>
        <DialogContent sx={{ maxHeight: 500, overflowY: "auto" }}>
          <Box component="form" id="edit-role-form" onSubmit={handleEditSubmit(handleEdit)} noValidate>
            <TextField
              {...registerEdit("name")}
              label={t("roles.roleName")}
              fullWidth
              error={!!editErrors.name}
              helperText={editErrors.name?.message}
              sx={{ mt: 1, mb: 2 }}
            />
            <TextField
              {...registerEdit("description")}
              label={t("common.description")}
              fullWidth
              multiline
              rows={2}
              sx={{ mb: 2, "& .MuiOutlinedInput-root": { height: "auto" } }}
            />
            <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", mb: 1.5, color: "text.secondary" }}>
              {t("roles.permissions")}
            </Typography>
            <Controller
              name="permissions"
              control={editControl}
              render={({ field }) => (
                <PermissionsEditor value={field.value} onChange={field.onChange} />
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="outlined" onClick={() => { setEditTarget(null); resetEdit(); }} sx={{ cursor: "pointer" }}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="edit-role-form"
            variant="contained"
            disabled={updateRole.isPending}
            sx={{ cursor: "pointer" }}
          >
            {updateRole.isPending ? <CircularProgress size={18} /> : t("common.save")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t("roles.deleteRole")}
        message={t("roles.deleteConfirm", { name: deleteTarget?.name ?? "" })}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        loading={deleteRole.isPending}
      />
    </Box>
  );
};

export default RolesPage;
