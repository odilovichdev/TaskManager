import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Avatar,
  AvatarGroup,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import { useProjects, useCreateProject, useDeleteProject } from "../api/hooks/useProjects";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { PageHeader } from "../components/common/PageHeader";
import { usePermissions } from "../hooks/usePermissions";
import type { Project } from "../types";

const PRESET_COLORS = [
  "#0369A1", "#7C3AED", "#DB2777", "#059669",
  "#D97706", "#DC2626", "#0F172A", "#334155",
];

const schema = z.object({
  name: z.string().min(1, "Project name is required").max(100),
  description: z.string().optional(),
  color: z.string().optional(),
});

type ProjectForm = z.infer<typeof schema>;

const ProjectCard = ({
  project,
  onDelete,
}: {
  project: Project;
  onDelete: (project: Project) => void;
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { can } = usePermissions();

  return (
    <Card
      sx={{
        height: "100%",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        transition: "transform 150ms ease, box-shadow 150ms ease",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        },
      }}
    >
      <CardContent sx={{ p: 3, flex: 1, display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <Box
          sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2 }}
          onClick={() => navigate(`/projects/${project.id}`)}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: project.color || "#0369A1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <FolderRoundedIcon sx={{ color: "#fff", fontSize: 20 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: "1rem", color: "text.primary" }} noWrap>
                {project.name}
              </Typography>
              <Chip
                label={t(`projects.status.${project.status}`)}
                size="small"
                sx={{
                  height: 18,
                  fontSize: "0.65rem",
                  fontWeight: 600,
                  color: project.status === "ACTIVE" ? "success.main" : "text.secondary",
                  bgcolor: project.status === "ACTIVE" ? "rgba(22,163,74,0.1)" : "action.selected",
                  mt: 0.25,
                }}
              />
            </Box>
          </Box>
          {can("project:delete") && (
            <Tooltip title={t("projects.deleteProject")}>
              <Box
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(project);
                }}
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
                  "&:hover": { color: "error.main", bgcolor: "rgba(220,38,38,0.08)" },
                }}
              >
                <DeleteRoundedIcon fontSize="small" />
              </Box>
            </Tooltip>
          )}
        </Box>

        {/* Description */}
        {project.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2, flex: 1, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
            onClick={() => navigate(`/projects/${project.id}`)}
          >
            {project.description}
          </Typography>
        )}

        {/* Footer */}
        <Box
          sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: "auto" }}
          onClick={() => navigate(`/projects/${project.id}`)}
        >
          <AvatarGroup
            max={4}
            sx={{
              "& .MuiAvatar-root": { width: 24, height: 24, fontSize: "0.625rem", border: "2px solid", borderColor: "background.paper" },
            }}
          >
            {(project.members || []).map((m) => (
              <Tooltip key={m.id} title={m.user.fullName || ""}>
                <Avatar sx={{ bgcolor: "#0369A1", fontSize: "0.625rem" }}>
                  {m.user.fullName?.charAt(0) || "?"}
                </Avatar>
              </Tooltip>
            ))}
          </AvatarGroup>
          <Chip
            label={`${project._count?.tasks || 0} ${t("common.task")}`}
            size="small"
            sx={{ height: 22, fontSize: "0.7rem", bgcolor: "action.selected", color: "text.secondary" }}
          />
        </Box>
      </CardContent>
    </Card>
  );
};

const ProjectsPage = () => {
  const { t } = useTranslation();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);

  const { data: projects, isLoading } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const { can } = usePermissions();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ProjectForm>({
    resolver: zodResolver(schema),
    defaultValues: { color: PRESET_COLORS[0] },
  });

  const handleCreate = (data: ProjectForm) => {
    createProject.mutate(
      { name: data.name!, description: data.description, color: selectedColor },
      {
        onSuccess: () => {
          setCreateOpen(false);
          reset();
          setSelectedColor(PRESET_COLORS[0]);
        },
      }
    );
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteProject.mutate(deleteTarget.id, {
        onSuccess: () => setDeleteTarget(null),
      });
    }
  };

  return (
    <Box>
      <PageHeader
        title={t("projects.title")}
        subtitle={t("projects.subtitle")}
        action={
          can("project:create") ? (
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{ cursor: "pointer" }}
            >
              {t("projects.newProject")}
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <Grid container spacing={2}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
              <Skeleton variant="rectangular" height={180} sx={{ borderRadius: 3 }} />
            </Grid>
          ))}
        </Grid>
      ) : projects && projects.length > 0 ? (
        <Grid container spacing={2}>
          {projects.map((project) => (
            <Grid key={project.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <ProjectCard project={project} onDelete={setDeleteTarget} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Card sx={{ textAlign: "center", py: 8 }}>
          <FolderRoundedIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
          <Typography variant="h4" sx={{ color: "text.secondary", mb: 1 }}>
            {t("projects.noProjects")}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Create your first project to get started
          </Typography>
          {can("project:create") && (
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{ cursor: "pointer" }}
            >
              {t("projects.newProject")}
            </Button>
          )}
        </Card>
      )}

      {/* Create project dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 1 }}>{t("projects.createTitle")}</DialogTitle>
        <DialogContent>
          <Box component="form" id="create-project-form" onSubmit={handleSubmit(handleCreate)} noValidate>
            <TextField
              {...register("name")}
              label={t("projects.projectName")}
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
              rows={3}
              sx={{ mb: 2, "& .MuiOutlinedInput-root": { height: "auto" } }}
            />

            {/* Color picker */}
            <Typography sx={{ fontWeight: 500, fontSize: "0.875rem", mb: 1, color: "text.secondary" }}>
              Project Color
            </Typography>
            <Controller
              name="color"
              control={control}
              render={() => (
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {PRESET_COLORS.map((color) => (
                    <Box
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 1.5,
                        bgcolor: color,
                        cursor: "pointer",
                        border: selectedColor === color ? `3px solid #fff` : "3px solid transparent",
                        outline: selectedColor === color ? `2px solid ${color}` : "none",
                        transition: "all 150ms ease",
                        "&:hover": { transform: "scale(1.1)" },
                      }}
                    />
                  ))}
                </Box>
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            variant="outlined"
            onClick={() => {
              setCreateOpen(false);
              reset();
            }}
            sx={{ cursor: "pointer" }}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-project-form"
            variant="contained"
            disabled={createProject.isPending}
            sx={{ cursor: "pointer" }}
          >
            {createProject.isPending ? <CircularProgress size={18} /> : t("common.create")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t("projects.deleteProject")}
        message={t("projects.deleteConfirm", { name: deleteTarget?.name ?? "" })}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        loading={deleteProject.isPending}
      />
    </Box>
  );
};

export default ProjectsPage;
