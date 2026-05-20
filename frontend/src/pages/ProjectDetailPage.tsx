import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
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
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import { useTheme } from "@mui/material/styles";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  useDroppable,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useProject } from "../api/hooks/useProjects";
import { useProjectTasks, useCreateTask, useUpdateTaskStatus, useDeleteTask } from "../api/hooks/useTasks";
import { useUsers } from "../api/hooks/useUsers";
import { StatusChip, PriorityChip } from "../components/common/StatusChip";
import { UserAvatar } from "../components/common/UserAvatar";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { getSocket, connectSocket } from "../socket/socket";
import { queryClient } from "../api/queryClient";
import { usePermissions } from "../hooks/usePermissions";
import dayjs from "dayjs";
import type { Task, TaskStatus } from "../types";

const STATUSES: TaskStatus[] = ["BACKLOG", "TODO", "IN_PROGRESS", "REVIEW", "DONE", "CANCELLED"];

const STATUS_COLORS: Record<TaskStatus, string> = {
  BACKLOG: "#94A3B8",
  TODO: "#3B82F6",
  IN_PROGRESS: "#F59E0B",
  REVIEW: "#8B5CF6",
  DONE: "#10B981",
  CANCELLED: "#EF4444",
};

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  assigneeId: z.string().optional(),
  deadline: z.string().optional(),
});

type TaskForm = z.infer<typeof schema>;

// ─── TaskCard ────────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task;
  onClick: () => void;
  onDelete?: (task: Task) => void;
  canDelete?: boolean;
  overlay?: boolean;
}

const TaskCard = ({ task, onClick, onDelete, canDelete, overlay }: TaskCardProps) => {
  const { t } = useTranslation();
  return (
    <Card
      sx={{
        mb: overlay ? 0 : 1.5,
        cursor: overlay ? "grabbing" : "pointer",
        transition: "transform 150ms ease, box-shadow 150ms ease",
        boxShadow: overlay ? "0 8px 24px rgba(0,0,0,0.18)" : undefined,
        position: "relative",
        "&:hover": overlay ? {} : {
          transform: "translateY(-1px)",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          "& .task-delete-btn": { opacity: 1 },
        },
      }}
      onClick={overlay ? undefined : onClick}
    >
      {/* Delete button — faqat hover da va task:delete ruxsati bo'lsa */}
      {canDelete && !overlay && onDelete && (
        <IconButton
          className="task-delete-btn"
          size="small"
          onClick={(e) => { e.stopPropagation(); onDelete(task); }}
          sx={{
            position: "absolute",
            top: 6,
            right: 6,
            opacity: 0,
            transition: "opacity 150ms ease",
            color: "text.disabled",
            width: 24,
            height: 24,
            cursor: "pointer",
            "&:hover": { color: "error.main", bgcolor: "rgba(220,38,38,0.08)" },
          }}
        >
          <DeleteRoundedIcon sx={{ fontSize: 14 }} />
        </IconButton>
      )}

      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography sx={{ fontWeight: 500, fontSize: "0.875rem", mb: 1, color: "text.primary", pr: canDelete ? 3 : 0 }}>
          {task.title}
        </Typography>

        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mb: 1 }}>
          <PriorityChip priority={task.priority} />
          {task.labels?.slice(0, 2).map(({ label }) => (
            <Chip
              key={label.id}
              label={label.name}
              size="small"
              sx={{
                height: 20,
                fontSize: "0.65rem",
                bgcolor: `${label.color}20`,
                color: label.color,
                fontWeight: 600,
                borderRadius: "4px",
              }}
            />
          ))}
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
          onClick={(e) => e.stopPropagation()}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {task.assignee && (
              <Tooltip title={task.assignee.fullName || ""}>
                <Box><UserAvatar name={task.assignee.fullName} size={22} /></Box>
              </Tooltip>
            )}
            {task._count?.subtasks !== undefined && task._count.subtasks > 0 && (
              <Typography sx={{ fontSize: "0.7rem", color: "text.secondary" }}>
                {t("tasks.subtasksCount", { count: task._count.subtasks })}
              </Typography>
            )}
          </Box>
          {task.deadline && (
            <Typography sx={{
              fontSize: "0.7rem",
              color: dayjs(task.deadline).isBefore(dayjs()) ? "error.main" : "text.secondary",
            }}>
              {dayjs(task.deadline).format("MMM D")}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

// ─── SortableTaskCard ─────────────────────────────────────────────────────────

interface SortableTaskCardProps {
  task: Task;
  onClick: () => void;
  onDelete?: (task: Task) => void;
  canDelete?: boolean;
}

const SortableTaskCard = ({ task, onClick, onDelete, canDelete }: SortableTaskCardProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });

  const style: React.CSSProperties = isDragging
    ? { visibility: "hidden" }
    : { transition: "none" };

  return (
    <Box ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard task={task} onClick={onClick} onDelete={onDelete} canDelete={canDelete} />
    </Box>
  );
};

// ─── KanbanColumn ─────────────────────────────────────────────────────────────

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onAddTask: (status: TaskStatus) => void;
  onTaskClick: (taskId: string) => void;
  onDeleteTask?: (task: Task) => void;
  canDelete?: boolean;
  isDragOver: boolean;
}

const KanbanColumn = ({ status, tasks, onAddTask, onTaskClick, onDeleteTask, canDelete, isDragOver }: KanbanColumnProps) => {
  const { setNodeRef } = useDroppable({ id: status });
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const { t } = useTranslation();

  return (
    <Box
      ref={setNodeRef}
      sx={{
        minWidth: 280,
        flex: "0 0 280px",
        bgcolor: isDragOver
          ? "rgba(3,105,161,0.08)"
          : isDark
            ? "rgba(30,41,59,0.8)"
            : "rgba(248,250,252,0.95)",
        borderRadius: 2,
        border: isDragOver ? "1.5px solid rgba(3,105,161,0.4)" : "1px solid",
        borderColor: isDragOver ? "primary.light" : "divider",
        display: "flex",
        flexDirection: "column",
        maxHeight: "calc(100vh - 200px)",
        transition: "background 150ms ease, border-color 150ms ease",
      }}
    >
      {/* Column header */}
      <Box
        sx={{
          p: 2,
          pb: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box
            sx={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: STATUS_COLORS[status],
              flexShrink: 0,
            }}
          />
          <Typography sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "text.primary" }}>
            {t(`tasks.status.${status}`)}
          </Typography>
          <Box
            sx={{
              minWidth: 20,
              height: 20,
              borderRadius: 10,
              bgcolor: "action.selected",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              px: 0.75,
            }}
          >
            <Typography sx={{ fontSize: "0.6875rem", fontWeight: 600, color: "text.secondary" }}>
              {tasks.length}
            </Typography>
          </Box>
        </Box>
        <Tooltip title={t("tasks.addTask")}>
          <Box
            onClick={() => onAddTask(status)}
            sx={{
              width: 28,
              height: 28,
              borderRadius: 1.5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "text.secondary",
              transition: "all 150ms ease",
              "&:hover": { color: "primary.main", bgcolor: "action.hover" },
            }}
          >
            <AddRoundedIcon fontSize="small" />
          </Box>
        </Tooltip>
      </Box>

      {/* Tasks */}
      <Box
        sx={{
          p: 1.5,
          overflowY: "auto",
          flex: 1,
        }}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onClick={() => onTaskClick(task.id)} onDelete={onDeleteTask} canDelete={canDelete} />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <Box
            sx={{
              textAlign: "center",
              py: 4,
              color: isDragOver ? "primary.main" : "text.disabled",
              borderRadius: 2,
              border: "1.5px dashed",
              borderColor: isDragOver ? "primary.light" : "divider",
              transition: "all 150ms ease",
            }}
          >
            <Typography sx={{ fontSize: "0.8125rem" }}>
              {isDragOver ? t("tasks.dropHere") : t("tasks.noTasks")}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

// ─── ProjectDetailPage ────────────────────────────────────────────────────────

const ProjectDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>("TODO");
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const { t } = useTranslation();
  const { can } = usePermissions();
  const { data: project, isLoading: projectLoading } = useProject(id!);
  const { data: tasks, isLoading: tasksLoading } = useProjectTasks(id!);
  const { data: users } = useUsers();
  const createTask = useCreateTask();
  const updateTaskStatus = useUpdateTaskStatus();
  const deleteTask = useDeleteTask();
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  // Local tasks — sinxron drag update uchun (flicker yo'q)
  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  useEffect(() => {
    if (tasks) setLocalTasks(tasks);
  }, [tasks]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TaskForm>({
    resolver: zodResolver(schema),
  });

  // ─── Socket.io real-time updates ───────────────────────────────────────────
  useEffect(() => {
    connectSocket();
    const socket = getSocket();

    socket.emit("join:project", { projectId: id });

    socket.on("task:created", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "project", id] });
    });
    socket.on("task:updated", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "project", id] });
    });
    socket.on("task:status", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "project", id] });
    });
    socket.on("task:deleted", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "project", id] });
    });

    return () => {
      socket.emit("leave:project", { projectId: id });
      socket.off("task:created");
      socket.off("task:updated");
      socket.off("task:status");
      socket.off("task:deleted");
    };
  }, [id]);

  // ─── DnD sensors ──────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        // Require 8px movement before drag starts — prevents click conflicts
        distance: 8,
      },
    }),
  );

  // ─── DnD handlers ─────────────────────────────────────────────────────────
  const handleDragStart = (event: DragStartEvent) => {
    const task = localTasks.find((t) => t.id === event.active.id);
    setActiveTask(task || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    if (!event.over) { setDragOverStatus(null); return; }
    const overId = String(event.over.id);
    if (STATUSES.includes(overId as TaskStatus)) {
      setDragOverStatus(overId as TaskStatus);
    } else {
      const overTask = localTasks.find((t) => t.id === overId);
      setDragOverStatus(overTask ? overTask.status : null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);
    setDragOverStatus(null);
    if (!over) return;

    const draggedTask = localTasks.find((t) => t.id === active.id);
    if (!draggedTask) return;

    const overId = String(over.id);
    const targetStatus: TaskStatus = STATUSES.includes(overId as TaskStatus)
      ? (overId as TaskStatus)
      : localTasks.find((t) => t.id === overId)?.status || draggedTask.status;

    if (targetStatus === draggedTask.status) return;

    // 1. Sinxron local yangilash — animatsiyasiz darhol
    setLocalTasks((prev) =>
      prev.map((t) => (t.id === draggedTask.id ? { ...t, status: targetStatus } : t))
    );

    // 2. API request
    updateTaskStatus.mutate(
      { id: draggedTask.id, status: targetStatus, projectId: id! },
      {
        onError: () => {
          // Xato bo'lsa — orqaga qaytarish
          setLocalTasks((prev) =>
            prev.map((t) => (t.id === draggedTask.id ? { ...t, status: draggedTask.status } : t))
          );
        },
      }
    );
  };

  // ─── Helpers ───────────────────────────────────────────────────────────────
  const getTasksByStatus = (status: TaskStatus) => localTasks.filter((t) => t.status === status);

  const handleOpenCreate = (status: TaskStatus) => {
    setDefaultStatus(status);
    setValue("priority", "MEDIUM");
    setCreateOpen(true);
  };

  const handleCreate = (data: TaskForm) => {
    createTask.mutate(
      {
        projectId: id!,
        title: data.title!,
        status: defaultStatus,
        priority: data.priority || "MEDIUM",
        assigneeId: data.assigneeId,
        deadline: data.deadline,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          reset();
        },
      },
    );
  };

  // ─── Loading state ─────────────────────────────────────────────────────────
  if (projectLoading) {
    return (
      <Box>
        <Skeleton width={200} height={32} sx={{ mb: 1 }} />
        <Skeleton width={400} height={20} sx={{ mb: 3 }} />
        <Box sx={{ display: "flex", gap: 2 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              variant="rectangular"
              width={280}
              height={400}
              sx={{ borderRadius: 2 }}
            />
          ))}
        </Box>
      </Box>
    );
  }

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
        <Button
          variant="text"
          startIcon={<ArrowBackRoundedIcon />}
          onClick={() => navigate("/projects")}
          sx={{ color: "text.secondary", cursor: "pointer", minWidth: 0 }}
        >
          {t("nav.projects")}
        </Button>
        <Typography sx={{ color: "text.disabled" }}>/</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              bgcolor: project?.color || "#0369A1",
            }}
          />
          <Typography variant="h3" sx={{ fontWeight: 700, color: "text.primary" }}>
            {project?.name}
          </Typography>
        </Box>
        {project?.status && (
          <Chip
            label={project.status}
            size="small"
            sx={{
              ml: 1,
              color: project.status === "ACTIVE" ? "success.main" : "text.secondary",
              bgcolor: project.status === "ACTIVE" ? "rgba(22,163,74,0.1)" : "action.selected",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          />
        )}
      </Box>

      {/* Kanban board */}
      {tasksLoading ? (
        <Box
          sx={{ display: "flex", gap: 2, overflowX: "auto", pb: 2, bgcolor: "background.default" }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              variant="rectangular"
              sx={{ minWidth: 280, height: 400, borderRadius: 2, flexShrink: 0 }}
            />
          ))}
        </Box>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <Box
            sx={{
              display: "flex",
              gap: 2,
              overflowX: "auto",
              pb: 2,
              bgcolor: "background.default",
            }}
          >
            {STATUSES.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                tasks={getTasksByStatus(status)}
                onAddTask={handleOpenCreate}
                onTaskClick={(taskId) => navigate(`/projects/${id}/tasks/${taskId}`)}
                onDeleteTask={setDeleteTarget}
                canDelete={can("task:delete")}
                isDragOver={dragOverStatus === status}
              />
            ))}
          </Box>

          {/* Ghost card — drop animatsiyasiz (dropAnimation=null) */}
          <DragOverlay dropAnimation={null}>
            {activeTask ? <TaskCard task={activeTask} onClick={() => {}} overlay /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create task dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {t("tasks.createIn")} <StatusChip status={defaultStatus} />
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            id="create-task-form"
            onSubmit={handleSubmit(handleCreate)}
            noValidate
          >
            <TextField
              {...register("title")}
              label={t("tasks.taskTitle")}
              fullWidth
              error={!!errors.title}
              helperText={errors.title?.message}
              sx={{ mt: 1, mb: 2 }}
            />

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>{t("common.priority")}</InputLabel>
              <Select
                {...register("priority")}
                label={t("common.priority")}
                defaultValue="MEDIUM"
                sx={{ height: 48 }}
              >
                <MenuItem value="LOW" sx={{ cursor: "pointer" }}>
                  {t("tasks.priority.LOW")}
                </MenuItem>
                <MenuItem value="MEDIUM" sx={{ cursor: "pointer" }}>
                  {t("tasks.priority.MEDIUM")}
                </MenuItem>
                <MenuItem value="HIGH" sx={{ cursor: "pointer" }}>
                  {t("tasks.priority.HIGH")}
                </MenuItem>
                <MenuItem value="URGENT" sx={{ cursor: "pointer" }}>
                  {t("tasks.priority.URGENT")}
                </MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>{t("tasks.assignee")}</InputLabel>
              <Select
                {...register("assigneeId")}
                label={t("tasks.assignee")}
                defaultValue=""
                sx={{ height: 48 }}
              >
                <MenuItem value="" sx={{ cursor: "pointer" }}>
                  {t("tasks.unassigned")}
                </MenuItem>
                {(users || []).map((u) => (
                  <MenuItem key={u.id} value={u.id} sx={{ cursor: "pointer" }}>
                    {u.fullName || u.email}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              {...register("deadline")}
              label={t("common.deadline")}
              type="date"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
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
            form="create-task-form"
            variant="contained"
            disabled={createTask.isPending}
            sx={{ cursor: "pointer" }}
          >
            {createTask.isPending ? <CircularProgress size={18} /> : t("tasks.newTask")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete task confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t("tasks.deleteTask")}
        message={t("tasks.deleteTaskConfirm", { title: deleteTarget?.title ?? "" })}
        onConfirm={() => {
          if (!deleteTarget) return;
          setLocalTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
          deleteTask.mutate(
            { id: deleteTarget.id, projectId: id! },
            {
              onError: () => {
                setLocalTasks((prev) => [...prev, deleteTarget]);
              },
            }
          );
          setDeleteTarget(null);
        }}
        onClose={() => setDeleteTarget(null)}
        loading={deleteTask.isPending}
      />
    </Box>
  );
};

export default ProjectDetailPage;
