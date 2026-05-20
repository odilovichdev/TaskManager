import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  Divider,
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
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import {
  useTask,
  useUpdateTask,
  useUpdateTaskStatus,
  useSubtasks,
  useCreateSubtask,
  useUpdateSubtask,
  useDeleteSubtask,
  useComments,
  useCreateComment,
  useAttachments,
  useUploadAttachment,
  useDeleteAttachment,
} from "../api/hooks/useTasks";

// Strip the /api suffix to get the file-server origin (uploads are served at /uploads/*)
const BACKEND_URL = ((import.meta.env.VITE_API_URL as string) || "http://localhost:3000/api")
  .replace(/\/api\/?$/, "");

const isImageAttachment = (att: { mimetype?: string; filename?: string }) => {
  if (att.mimetype?.startsWith("image/")) return true;
  return /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(att.filename || "");
};

// Isolated comment input — avoids re-rendering the whole page on each keystroke
const CommentInput = ({ taskId }: { taskId: string }) => {
  const [text, setText] = useState("");
  const createComment = useCreateComment();
  const { t } = useTranslation();

  const handleSubmit = () => {
    if (!text.trim()) return;
    createComment.mutate(
      { taskId, content: text.trim() },
      { onSuccess: () => setText("") }
    );
  };

  return (
    <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
      <TextField
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("tasks.writeComment")}
        fullWidth
        multiline
        maxRows={4}
        sx={{ "& .MuiOutlinedInput-root": { height: "auto" } }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
        }}
      />
      <IconButton
        onClick={handleSubmit}
        disabled={!text.trim() || createComment.isPending}
        color="primary"
        sx={{ cursor: "pointer", alignSelf: "flex-start", mt: 0.5 }}
      >
        <SendRoundedIcon />
      </IconButton>
    </Box>
  );
};
import { useUsers } from "../api/hooks/useUsers";
import { useLabels } from "../api/hooks/useLabels";
import { StatusChip, PriorityChip } from "../components/common/StatusChip";
import { UserAvatar } from "../components/common/UserAvatar";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { usePermissions } from "../hooks/usePermissions";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import type { TaskStatus } from "../types";

dayjs.extend(relativeTime);

const STATUSES: TaskStatus[] = ["BACKLOG", "TODO", "IN_PROGRESS", "REVIEW", "DONE", "CANCELLED"];

const TaskDetailPage = () => {
  const { id: projectId, taskId } = useParams<{ id: string; taskId: string }>();
  const navigate = useNavigate();
  const [newSubtask, setNewSubtask] = useState("");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState("");
  const [savingField, setSavingField] = useState<string | null>(null);
  const [togglingSubtaskId, setTogglingSubtaskId] = useState<string | null>(null);
  const { can } = usePermissions();
  const { t } = useTranslation();

  const { data: task, isLoading } = useTask(taskId!);
  const { data: subtasks } = useSubtasks(taskId!);
  const { data: comments } = useComments(taskId!);
  const { data: attachments } = useAttachments(taskId!);
  const { data: users } = useUsers();
  const { data: labels } = useLabels();

  const updateTask = useUpdateTask();
  const updateStatus = useUpdateTaskStatus();
  const createSubtask = useCreateSubtask();
  const updateSubtask = useUpdateSubtask();
  const deleteSubtask = useDeleteSubtask();
  const [deleteSubtaskTarget, setDeleteSubtaskTarget] = useState<{ id: string; title: string } | null>(null);
  const uploadAttachment = useUploadAttachment();
  const deleteAttachment = useDeleteAttachment();
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  const handleStatusChange = (status: TaskStatus) => {
    setSavingField("status");
    updateStatus.mutate(
      { id: taskId!, status, projectId: projectId! },
      { onSettled: () => setSavingField(null) }
    );
  };

  const handlePriorityChange = (priority: string) => {
    setSavingField("priority");
    updateTask.mutate(
      { id: taskId!, projectId, priority },
      { onSettled: () => setSavingField(null) }
    );
  };

  const handleAssigneeChange = (assigneeId: string) => {
    setSavingField("assignee");
    updateTask.mutate(
      { id: taskId!, projectId, assigneeId: assigneeId || undefined },
      { onSettled: () => setSavingField(null) }
    );
  };

  const handleDeadlineChange = (deadline: string) => {
    setSavingField("deadline");
    updateTask.mutate(
      { id: taskId!, projectId, deadline: deadline || undefined },
      { onSettled: () => setSavingField(null) }
    );
  };

  const handleTitleSave = () => {
    if (titleValue.trim()) {
      updateTask.mutate({ id: taskId!, projectId, title: titleValue.trim() });
    }
    setEditingTitle(false);
  };

  const handleAddSubtask = () => {
    if (newSubtask.trim()) {
      createSubtask.mutate(
        { taskId: taskId!, title: newSubtask.trim(), status: "TODO", priority: "MEDIUM" },
        { onSuccess: () => { setNewSubtask(""); setAddingSubtask(false); } }
      );
    }
  };

  const handleToggleSubtask = (subtaskId: string, isDone: boolean) => {
    setTogglingSubtaskId(subtaskId);
    updateSubtask.mutate(
      { id: subtaskId, taskId: taskId!, status: isDone ? "DONE" : "TODO" },
      { onSettled: () => setTogglingSubtaskId(null) }
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadAttachment.mutate({ taskId: taskId!, file });
      e.target.value = "";
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ maxWidth: 1200, mx: "auto" }}>
        <Skeleton width={300} height={32} sx={{ mb: 2 }} />
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 3 }}>
          <Box>
            <Skeleton height={48} sx={{ mb: 2 }} />
            <Skeleton height={120} sx={{ mb: 2 }} />
          </Box>
          <Skeleton height={400} />
        </Box>
      </Box>
    );
  }

  if (!task) return null;

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto" }}>
      {/* Back button */}
      <Button
        variant="text"
        startIcon={<ArrowBackRoundedIcon />}
        onClick={() => navigate(`/projects/${projectId}`)}
        sx={{ cursor: "pointer", color: "text.secondary", mb: 2 }}
      >
        {t("tasks.backToBoard")}
      </Button>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 320px" }, gap: 3 }}>
        {/* Main content */}
        <Box>
          {/* Title */}
          <Box sx={{ mb: 3 }}>
            {editingTitle ? (
              <Box sx={{ display: "flex", gap: 1 }}>
                <TextField
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  fullWidth
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleTitleSave()}
                  sx={{ "& .MuiOutlinedInput-root": { fontSize: "1.5rem", fontWeight: 700 } }}
                />
                <Button variant="contained" onClick={handleTitleSave} sx={{ cursor: "pointer" }}>
                  {t("common.save")}
                </Button>
                <Button variant="outlined" onClick={() => setEditingTitle(false)} sx={{ cursor: "pointer" }}>
                  {t("common.cancel")}
                </Button>
              </Box>
            ) : (
              <Typography
                variant="h2"
                sx={{
                  fontWeight: 700,
                  color: "text.primary",
                  cursor: "pointer",
                  "&:hover": { color: "primary.main" },
                  transition: "color 150ms ease",
                }}
                onClick={() => { setTitleValue(task.title); setEditingTitle(true); }}
              >
                {task.title}
              </Typography>
            )}
            <Box sx={{ display: "flex", gap: 1, mt: 1.5, flexWrap: "wrap" }}>
              <StatusChip status={task.status} />
              <PriorityChip priority={task.priority} />
              {task.labels?.map(({ label }) => (
                <Chip
                  key={label.id}
                  label={label.name}
                  size="small"
                  sx={{
                    height: 22,
                    fontSize: "0.7rem",
                    bgcolor: `${label.color}20`,
                    color: label.color,
                    fontWeight: 600,
                    borderRadius: "6px",
                  }}
                />
              ))}
            </Box>
          </Box>

          {/* Description */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", mb: 1.5, color: "text.secondary" }}>
                {t("common.description")}
              </Typography>
              <TextField
                multiline
                minRows={3}
                fullWidth
                defaultValue={task.description || ""}
                placeholder={t("tasks.addDescription")}
                onBlur={(e) => {
                  if (e.target.value !== (task.description || "")) {
                    updateTask.mutate({ id: taskId!, projectId, description: e.target.value });
                  }
                }}
                sx={{ "& .MuiOutlinedInput-root": { height: "auto" } }}
              />
            </CardContent>
          </Card>

          {/* Subtasks */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", color: "text.secondary" }}>
                  {t("tasks.subtasks")} ({subtasks?.length || 0})
                </Typography>
                <Button
                  size="small"
                  startIcon={<AddRoundedIcon />}
                  onClick={() => setAddingSubtask(true)}
                  sx={{ cursor: "pointer" }}
                >
                  {t("common.add")}
                </Button>
              </Box>

              {addingSubtask && (
                <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
                  <TextField
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    placeholder={t("tasks.subtaskTitle")}
                    fullWidth
                    size="small"
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && handleAddSubtask()}
                    sx={{ "& .MuiOutlinedInput-root": { height: 40 } }}
                  />
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleAddSubtask}
                    disabled={createSubtask.isPending}
                    sx={{ cursor: "pointer", whiteSpace: "nowrap" }}
                  >
                    {t("common.add")}
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setAddingSubtask(false)}
                    sx={{ cursor: "pointer" }}
                  >
                    {t("common.cancel")}
                  </Button>
                </Box>
              )}

              {(subtasks || []).map((subtask) => (
                <Box
                  key={subtask.id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    p: 1,
                    borderRadius: 1.5,
                    transition: "background 150ms ease",
                    "&:hover": {
                      bgcolor: "action.hover",
                      "& .subtask-delete-btn": { opacity: 1 },
                    },
                  }}
                >
                  <Box sx={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {togglingSubtaskId === subtask.id ? (
                      <CircularProgress size={18} />
                    ) : (
                      <Checkbox
                        checked={subtask.status === "DONE"}
                        onChange={(e) => handleToggleSubtask(subtask.id, e.target.checked)}
                        sx={{ p: 0.5, cursor: "pointer" }}
                        size="small"
                        disabled={togglingSubtaskId !== null}
                      />
                    )}
                  </Box>
                  <Typography
                    sx={{
                      fontSize: "0.875rem",
                      flex: 1,
                      textDecoration: subtask.status === "DONE" ? "line-through" : "none",
                      color: subtask.status === "DONE" ? "text.disabled" : "text.secondary",
                    }}
                  >
                    {subtask.title}
                  </Typography>
                  <PriorityChip priority={subtask.priority} />
                  {can("subtask:delete") && (
                    <Tooltip title={t("tasks.deleteSubtask")}>
                      <IconButton
                        className="subtask-delete-btn"
                        size="small"
                        onClick={() => setDeleteSubtaskTarget({ id: subtask.id, title: subtask.title })}
                        sx={{
                          opacity: 0,
                          transition: "opacity 150ms ease",
                          color: "text.disabled",
                          cursor: "pointer",
                          "&:hover": { color: "error.main", bgcolor: "rgba(220,38,38,0.08)" },
                        }}
                      >
                        <DeleteRoundedIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              ))}

              {(!subtasks || subtasks.length === 0) && !addingSubtask && (
                <Typography sx={{ fontSize: "0.8125rem", color: "text.disabled", textAlign: "center", py: 2 }}>
                  {t("tasks.noSubtasksYet")}
                </Typography>
              )}
            </CardContent>
          </Card>

          {/* Comments */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", mb: 2, color: "text.secondary" }}>
                {t("tasks.comments")} ({comments?.length || 0})
              </Typography>

              {/* Add comment — isolated component to prevent parent re-render lag */}
              <CommentInput taskId={taskId!} />

              {/* Comments list */}
              {(comments || []).map((comment) => (
                <Box key={comment.id} sx={{ display: "flex", gap: 1.5, mb: 2 }}>
                  <UserAvatar name={comment.author.fullName} avatar={comment.author.avatar} size={32} />
                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "text.primary" }}>
                        {comment.author.fullName}
                      </Typography>
                      <Typography sx={{ fontSize: "0.75rem", color: "text.disabled" }}>
                        {dayjs(comment.createdAt).fromNow()}
                      </Typography>
                    </Box>
                    <Typography
                      sx={{
                        fontSize: "0.875rem",
                        color: "text.secondary",
                        mt: 0.5,
                        p: 1.5,
                        bgcolor: "action.hover",
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: "divider",
                      }}
                    >
                      {comment.content}
                    </Typography>
                  </Box>
                </Box>
              ))}

              {(!comments || comments.length === 0) && (
                <Typography sx={{ fontSize: "0.8125rem", color: "text.disabled", textAlign: "center", py: 2 }}>
                  {t("tasks.noCommentsYet")}
                </Typography>
              )}
            </CardContent>
          </Card>

          {/* Attachments */}
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", color: "text.secondary" }}>
                  {t("tasks.attachments")} ({attachments?.length || 0})
                </Typography>
                <label htmlFor="attachment-upload">
                  <Button
                    component="span"
                    size="small"
                    startIcon={
                      uploadAttachment.isPending ? (
                        <CircularProgress size={14} />
                      ) : (
                        <AttachFileRoundedIcon />
                      )
                    }
                    disabled={uploadAttachment.isPending}
                    sx={{ cursor: "pointer" }}
                  >
                    {t("tasks.uploadFile")}
                  </Button>
                </label>
                <input
                  id="attachment-upload"
                  type="file"
                  hidden
                  onChange={handleFileUpload}
                />
              </Box>

              {(attachments || []).map((att) => {
                const fileUrl = `${BACKEND_URL}${att.url}`;
                const displayName = att.originalName || att.filename;
                const isImage = isImageAttachment(att);

                return (
                  <Box
                    key={att.id}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      p: 1.5,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      mb: 1,
                      "&:hover": { bgcolor: "action.hover" },
                    }}
                  >
                    {isImage ? (
                      <Box
                        component="img"
                        src={fileUrl}
                        alt={displayName}
                        loading="lazy"
                        onClick={() => setPreviewImage({ url: fileUrl, name: displayName })}
                        sx={{
                          width: 56,
                          height: 56,
                          borderRadius: 1.5,
                          objectFit: "cover",
                          flexShrink: 0,
                          cursor: "pointer",
                          border: "1px solid",
                          borderColor: "divider",
                          transition: "transform 150ms ease",
                          "&:hover": { transform: "scale(1.05)" },
                        }}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: 56,
                          height: 56,
                          borderRadius: 1.5,
                          bgcolor: "action.hover",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <AttachFileRoundedIcon sx={{ color: "text.disabled" }} />
                      </Box>
                    )}

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        component={isImage ? "span" : "a"}
                        href={isImage ? undefined : fileUrl}
                        target={isImage ? undefined : "_blank"}
                        rel={isImage ? undefined : "noopener noreferrer"}
                        onClick={
                          isImage
                            ? () => setPreviewImage({ url: fileUrl, name: displayName })
                            : undefined
                        }
                        sx={{
                          display: "block",
                          fontWeight: 500,
                          fontSize: "0.8125rem",
                          color: "primary.main",
                          cursor: "pointer",
                          textDecoration: "none",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          "&:hover": { textDecoration: "underline" },
                        }}
                      >
                        {displayName}
                      </Typography>
                      <Typography sx={{ fontSize: "0.75rem", color: "text.disabled" }}>
                        {(att.size / 1024).toFixed(1)} KB
                      </Typography>
                    </Box>

                    <Tooltip title={t("common.delete")}>
                      <IconButton
                        size="small"
                        onClick={() => deleteAttachment.mutate({ id: att.id, taskId: taskId! })}
                        sx={{ cursor: "pointer", color: "text.disabled", "&:hover": { color: "error.main" } }}
                      >
                        <DeleteRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                );
              })}

              {(!attachments || attachments.length === 0) && (
                <Typography sx={{ fontSize: "0.8125rem", color: "text.disabled", textAlign: "center", py: 2 }}>
                  {t("tasks.noAttachmentsYet")}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Box>

        {/* Sidebar */}
        <Box>
          <Card sx={{ position: "sticky", top: 80 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography sx={{ fontWeight: 600, fontSize: "0.875rem", color: "text.secondary", mb: 2, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {t("tasks.details")}
              </Typography>

              {/* Status */}
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                  <Typography sx={{ fontWeight: 500, fontSize: "0.8125rem", color: "text.secondary" }}>
                    {t("common.status")}
                  </Typography>
                  {savingField === "status" && <CircularProgress size={12} />}
                </Box>
                <FormControl fullWidth size="small" disabled={savingField === "status"}>
                  <Select
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                    sx={{ height: 40 }}
                  >
                    {STATUSES.map((s) => (
                      <MenuItem key={s} value={s} sx={{ cursor: "pointer" }}>
                        <StatusChip status={s} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Priority */}
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                  <Typography sx={{ fontWeight: 500, fontSize: "0.8125rem", color: "text.secondary" }}>
                    {t("common.priority")}
                  </Typography>
                  {savingField === "priority" && <CircularProgress size={12} />}
                </Box>
                <FormControl fullWidth size="small" disabled={savingField === "priority"}>
                  <Select
                    value={task.priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                    sx={{ height: 40 }}
                  >
                    {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => (
                      <MenuItem key={p} value={p} sx={{ cursor: "pointer" }}>
                        <PriorityChip priority={p as "LOW" | "MEDIUM" | "HIGH" | "URGENT"} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Assignee */}
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                  <Typography sx={{ fontWeight: 500, fontSize: "0.8125rem", color: "text.secondary" }}>
                    {t("tasks.assignee")}
                  </Typography>
                  {savingField === "assignee" && <CircularProgress size={12} />}
                </Box>
                <FormControl fullWidth size="small" disabled={savingField === "assignee"}>
                  <Select
                    value={task.assignee?.id || ""}
                    onChange={(e) => handleAssigneeChange(e.target.value)}
                    sx={{ height: 40 }}
                    displayEmpty
                    renderValue={(val) => {
                      if (!val) return <Typography sx={{ color: "text.disabled", fontSize: "0.875rem" }}>{t("tasks.unassigned")}</Typography>;
                      const u = users?.find((u) => u.id === val);
                      return (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <UserAvatar name={u?.fullName} size={20} />
                          <Typography sx={{ fontSize: "0.875rem" }}>{u?.fullName || u?.email}</Typography>
                        </Box>
                      );
                    }}
                  >
                    <MenuItem value="" sx={{ cursor: "pointer" }}>
                      <Typography sx={{ color: "text.disabled" }}>{t("tasks.unassigned")}</Typography>
                    </MenuItem>
                    {(users || []).map((u) => (
                      <MenuItem key={u.id} value={u.id} sx={{ cursor: "pointer" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <UserAvatar name={u.fullName} size={24} />
                          <Typography sx={{ fontSize: "0.875rem" }}>{u.fullName || u.email}</Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Deadline */}
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                  <Typography sx={{ fontWeight: 500, fontSize: "0.8125rem", color: "text.secondary" }}>
                    {t("common.deadline")}
                  </Typography>
                  {savingField === "deadline" && <CircularProgress size={12} />}
                </Box>
                <TextField
                  type="date"
                  fullWidth
                  size="small"
                  disabled={savingField === "deadline"}
                  value={task.deadline ? dayjs(task.deadline).format("YYYY-MM-DD") : ""}
                  onChange={(e) => handleDeadlineChange(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ "& .MuiOutlinedInput-root": { height: 40 } }}
                />
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Labels */}
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                  <Typography sx={{ fontWeight: 500, fontSize: "0.8125rem", color: "text.secondary" }}>
                    {t("tasks.labels")}
                  </Typography>
                  {savingField === "labels" && <CircularProgress size={12} />}
                </Box>
                <FormControl fullWidth size="small" disabled={savingField === "labels"}>
                  <InputLabel>{t("tasks.selectLabels")}</InputLabel>
                  <Select
                    multiple
                    label={t("tasks.selectLabels")}
                    value={(task.labels || []).map((l) => l.label.id)}
                    onChange={(e) => {
                      setSavingField("labels");
                      updateTask.mutate(
                        { id: taskId!, projectId, labelIds: e.target.value as string[] },
                        { onSettled: () => setSavingField(null) }
                      );
                    }}
                    sx={{ height: 40 }}
                    renderValue={(selected) => (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {(selected as string[]).map((labelId) => {
                          const label = labels?.find((l) => l.id === labelId);
                          return label ? (
                            <Chip
                              key={labelId}
                              label={label.name}
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: "0.65rem",
                                bgcolor: `${label.color}20`,
                                color: label.color,
                              }}
                            />
                          ) : null;
                        })}
                      </Box>
                    )}
                  >
                    {(!labels || labels.length === 0) ? (
                      <MenuItem disabled>
                        <Typography sx={{ color: "text.disabled", fontSize: "0.875rem" }}>
                          Belgilar yo'q
                        </Typography>
                      </MenuItem>
                    ) : (
                      labels.map((label) => (
                        <MenuItem key={label.id} value={label.id} sx={{ cursor: "pointer" }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Box sx={{ width: 12, height: 12, borderRadius: "50%", bgcolor: label.color }} />
                            {label.name}
                          </Box>
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Creator */}
              <Box>
                <Typography sx={{ fontWeight: 500, fontSize: "0.8125rem", color: "text.secondary", mb: 0.75 }}>
                  {t("tasks.createdBy")}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <UserAvatar name={task.creator.fullName} size={24} />
                  <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>
                    {task.creator.fullName}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>

      {/* Delete subtask confirm */}
      <ConfirmDialog
        open={!!deleteSubtaskTarget}
        title={t("tasks.deleteSubtask")}
        message={t("tasks.deleteSubtaskConfirm", { title: deleteSubtaskTarget?.title ?? "" })}
        onConfirm={() => {
          if (!deleteSubtaskTarget) return;
          deleteSubtask.mutate(
            { id: deleteSubtaskTarget.id, taskId: taskId! },
            { onSettled: () => setDeleteSubtaskTarget(null) },
          );
        }}
        onClose={() => setDeleteSubtaskTarget(null)}
        loading={deleteSubtask.isPending}
      />

      {/* Image preview lightbox */}
      <Dialog
        open={!!previewImage}
        onClose={() => setPreviewImage(null)}
        maxWidth="lg"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              bgcolor: "rgba(0,0,0,0.95)",
              boxShadow: "none",
            },
          },
        }}
      >
        {previewImage && (
          <Box sx={{ position: "relative", display: "flex", flexDirection: "column" }}>
            {/* Header */}
            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                zIndex: 1,
                p: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)",
              }}
            >
              <Typography sx={{ color: "#fff", fontWeight: 500, fontSize: "0.875rem" }} noWrap>
                {previewImage.name}
              </Typography>
              <Box sx={{ display: "flex", gap: 0.5 }}>
                <IconButton
                  component="a"
                  href={previewImage.url}
                  download={previewImage.name}
                  size="small"
                  sx={{ color: "#fff", cursor: "pointer", "&:hover": { bgcolor: "rgba(255,255,255,0.1)" } }}
                >
                  <DownloadRoundedIcon fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={() => setPreviewImage(null)}
                  sx={{ color: "#fff", cursor: "pointer", "&:hover": { bgcolor: "rgba(255,255,255,0.1)" } }}
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>

            {/* Image */}
            <Box
              component="img"
              src={previewImage.url}
              alt={previewImage.name}
              sx={{
                maxWidth: "100%",
                maxHeight: "90vh",
                objectFit: "contain",
                display: "block",
                margin: "auto",
              }}
            />
          </Box>
        )}
      </Dialog>
    </Box>
  );
};

export default TaskDetailPage;
