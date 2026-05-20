import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import TaskRoundedIcon from "@mui/icons-material/TaskRounded";
import PlayCircleRoundedIcon from "@mui/icons-material/PlayCircleRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { useUser } from "../stores/authStore";
import { useProjects } from "../api/hooks/useProjects";
import { useProjectTasks } from "../api/hooks/useTasks";
import { StatusChip, PriorityChip } from "../components/common/StatusChip";
import { UserAvatar } from "../components/common/UserAvatar";
import dayjs from "dayjs";
import type { Task } from "../types";


interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  loading?: boolean;
}

const StatCard = ({ title, value, icon, color, bg, loading }: StatCardProps) => (
  <Card
    sx={{
      flex: 1,
      minWidth: 0,
    }}
  >
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <Box>
          {loading ? (
            <>
              <Skeleton width={80} height={14} sx={{ mb: 0.5 }} />
              <Skeleton width={48} height={32} />
            </>
          ) : (
            <>
              <Typography sx={{ fontSize: "0.75rem", fontWeight: 500, color: "text.secondary", mb: 0.5 }}>
                {title}
              </Typography>
              <Typography sx={{ fontSize: "1.875rem", fontWeight: 700, color: "text.primary" }}>
                {value}
              </Typography>
            </>
          )}
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2.5,
            background: bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color,
          }}
        >
          {icon}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

// Separate component to display tasks from a single project
const ProjectTaskRows = ({
  projectId,
  limit,
  onNavigate,
}: {
  projectId: string;
  limit: number;
  onNavigate: (projectId: string, taskId: string) => void;
}) => {
  const { t } = useTranslation();
  const { data: tasks } = useProjectTasks(projectId);
  return (
    <>
      {(tasks || []).slice(0, limit).map((task: Task) => (
        <TableRow
          key={task.id}
          hover
          onClick={() => onNavigate(task.projectId, task.id)}
          sx={{ cursor: "pointer" }}
        >
          <TableCell>
            <Typography sx={{ fontWeight: 500, fontSize: "0.875rem" }} noWrap>
              {task.title}
            </Typography>
          </TableCell>
          <TableCell>
            <StatusChip status={task.status} />
          </TableCell>
          <TableCell>
            <PriorityChip priority={task.priority} />
          </TableCell>
          <TableCell>
            {task.assignee ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <UserAvatar name={task.assignee.fullName} size={24} />
                <Typography sx={{ fontSize: "0.8125rem" }}>{task.assignee.fullName}</Typography>
              </Box>
            ) : (
              <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>
                {t("tasks.unassigned")}
              </Typography>
            )}
          </TableCell>
          <TableCell>
            <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>
              {task.deadline ? dayjs(task.deadline).format("MMM D, YYYY") : "—"}
            </Typography>
          </TableCell>
        </TableRow>
      ))}
    </>
  );
};

const DashboardPage = () => {
  const { t } = useTranslation();
  const user = useUser();
  const navigate = useNavigate();
  const { data: projects, isLoading: projectsLoading } = useProjects();

  // Aggregate task counts from projects
  const { totalTasks, inProgress, completed } = useMemo(() => {
    if (!projects) return { totalTasks: 0, inProgress: 0, completed: 0 };
    const total = projects.reduce((acc, p) => acc + (p._count?.tasks || 0), 0);
    return { totalTasks: total, inProgress: 0, completed: 0 };
  }, [projects]);

  const firstProjectIds = useMemo(() => {
    return (projects || []).slice(0, 3).map((p) => p.id);
  }, [projects]);

  const handleNavigateToTask = (projectId: string, taskId: string) => {
    navigate(`/projects/${projectId}/tasks/${taskId}`);
  };

  return (
    <Box>
      {/* Welcome */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h2" sx={{ fontWeight: 700, color: "text.primary" }}>
          {t("dashboard.welcome")}, {user?.fullName?.split(" ")[0] || "there"}
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
          {t("dashboard.subtitle")}
        </Typography>
      </Box>

      {/* Stats */}
      <Box sx={{ display: "flex", gap: 2, mb: 4, flexWrap: "wrap" }}>
        <StatCard
          title={t("dashboard.totalProjects")}
          value={projects?.length || 0}
          icon={<FolderRoundedIcon />}
          color="#0369A1"
          bg="rgba(3,105,161,0.1)"
          loading={projectsLoading}
        />
        <StatCard
          title={t("dashboard.totalTasks")}
          value={totalTasks}
          icon={<TaskRoundedIcon />}
          color="#7C3AED"
          bg="rgba(124,58,237,0.1)"
          loading={projectsLoading}
        />
        <StatCard
          title={t("dashboard.inProgress")}
          value={inProgress}
          icon={<PlayCircleRoundedIcon />}
          color="#D97706"
          bg="rgba(217,119,6,0.1)"
          loading={projectsLoading}
        />
        <StatCard
          title={t("dashboard.completed")}
          value={completed}
          icon={<CheckCircleRoundedIcon />}
          color="#16A34A"
          bg="rgba(22,163,74,0.1)"
          loading={projectsLoading}
        />
      </Box>

      {/* Recent tasks */}
      <Card>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{ p: 3, pb: 2, borderBottom: "1px solid", borderColor: "divider" }}>
            <Typography variant="h4" sx={{ fontWeight: 600, color: "text.primary" }}>
              {t("dashboard.recentTasks")}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {t("dashboard.recentTasksSubtitle")}
            </Typography>
          </Box>

          {projectsLoading ? (
            <Box sx={{ p: 2 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} height={52} sx={{ mb: 0.5, borderRadius: 1 }} />
              ))}
            </Box>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t("dashboard.task")}</TableCell>
                  <TableCell>{t("common.status")}</TableCell>
                  <TableCell>{t("common.priority")}</TableCell>
                  <TableCell>{t("tasks.assignee")}</TableCell>
                  <TableCell>{t("common.deadline")}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {firstProjectIds.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography color="text.secondary" sx={{ py: 4 }}>
                        {t("dashboard.noProjects")}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  firstProjectIds.map((pid) => (
                    <ProjectTaskRows
                      key={pid}
                      projectId={pid}
                      limit={4}
                      onNavigate={handleNavigateToTask}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Projects overview */}
      {!projectsLoading && projects && projects.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, color: "text.primary", mb: 2 }}>
            {t("dashboard.activeProjects")}
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {projects.slice(0, 6).map((project) => (
              <Card
                key={project.id}
                sx={{
                  width: 280,
                  cursor: "pointer",
                  transition: "transform 150ms ease",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
                    <Box
                      sx={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        bgcolor: project.color || "primary.main",
                        flexShrink: 0,
                      }}
                    />
                    <Typography sx={{ fontWeight: 600, fontSize: "0.9375rem" }} noWrap>
                      {project.name}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Chip
                      label={`${project._count?.tasks || 0} tasks`}
                      size="small"
                      sx={{ fontSize: "0.7rem", height: 20 }}
                    />
                    <Chip
                      label={project.status}
                      size="small"
                      sx={{
                        fontSize: "0.7rem",
                        height: 20,
                        color: project.status === "ACTIVE" ? "success.main" : "text.secondary",
                        bgcolor:
                          project.status === "ACTIVE" ? "rgba(22,163,74,0.1)" : "action.hover",
                      }}
                    />
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default DashboardPage;
