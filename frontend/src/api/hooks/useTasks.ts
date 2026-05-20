import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import api from "../axios";
import type { Task, TaskStatus, Subtask, Comment, Attachment } from "../../types";

export const useProjectTasks = (projectId: string) => {
  return useQuery({
    queryKey: ["tasks", "project", projectId],
    queryFn: async () => {
      const { data } = await api.get<Task[]>(`/projects/${projectId}/tasks`);
      return data;
    },
    enabled: !!projectId,
  });
};

export const useTask = (id: string) => {
  return useQuery({
    queryKey: ["tasks", id],
    queryFn: async () => {
      const { data } = await api.get<Task>(`/tasks/${id}`);
      return data;
    },
    enabled: !!id,
    refetchOnMount: "always",
    staleTime: 0,
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({
      projectId,
      ...payload
    }: {
      projectId: string;
      title: string;
      description?: string;
      status?: TaskStatus;
      priority?: string;
      deadline?: string;
      assigneeId?: string;
      labelIds?: string[];
    }) => {
      const { data } = await api.post<Task>(`/projects/${projectId}/tasks`, payload);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "project", variables.projectId] });
      enqueueSnackbar("Task created", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to create task", { variant: "error" });
    },
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({
      id,
      projectId,
      ...payload
    }: {
      id: string;
      projectId?: string;
      title?: string;
      description?: string;
      priority?: string;
      deadline?: string;
      assigneeId?: string;
      labelIds?: string[];
    }) => {
      const { data } = await api.patch<Task>(`/tasks/${id}`, payload);
      return { data, projectId };
    },
    onSuccess: ({ data, projectId }) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", data.id] });
      if (projectId) {
        queryClient.invalidateQueries({ queryKey: ["tasks", "project", projectId] });
      }
    },
    onError: () => {
      enqueueSnackbar("Failed to update task", { variant: "error" });
    },
  });
};

export const useUpdateTaskStatus = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus; projectId: string }) => {
      const { data } = await api.patch<Task>(`/tasks/${id}/status`, { status });
      return data;
    },
    onSuccess: (data, { projectId }) => {
      queryClient.setQueryData<Task[]>(["tasks", "project", projectId], (old) =>
        (old || []).map((t) => (t.id === data.id ? { ...t, ...data } : t))
      );
    },
    onError: () => {
      enqueueSnackbar("Status o'zgartirishda xatolik", { variant: "error" });
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ id, projectId }: { id: string; projectId: string }) => {
      await api.delete(`/tasks/${id}`);
      return projectId;
    },
    onSuccess: (projectId) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "project", projectId] });
      enqueueSnackbar("Task deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete task", { variant: "error" });
    },
  });
};

// Subtasks
export const useSubtasks = (taskId: string) => {
  return useQuery({
    queryKey: ["subtasks", taskId],
    queryFn: async () => {
      const { data } = await api.get<Subtask[]>(`/tasks/${taskId}/subtasks`);
      return data;
    },
    enabled: !!taskId,
    refetchOnMount: "always",
    staleTime: 0,
  });
};

export const useCreateSubtask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      taskId,
      ...payload
    }: {
      taskId: string;
      title: string;
      status?: TaskStatus;
      priority?: string;
      deadline?: string;
    }) => {
      const { data } = await api.post<Subtask>(`/tasks/${taskId}/subtasks`, payload);
      return { data, taskId };
    },
    onSuccess: ({ taskId }) => {
      queryClient.invalidateQueries({ queryKey: ["subtasks", taskId] });
      queryClient.invalidateQueries({ queryKey: ["tasks", taskId] });
    },
  });
};

export const useUpdateSubtask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      taskId,
      ...payload
    }: {
      id: string;
      taskId: string;
      title?: string;
      status?: TaskStatus;
    }) => {
      const { data } = await api.patch<Subtask>(`/subtasks/${id}`, payload);
      return { data, taskId };
    },
    onSuccess: ({ taskId }) => {
      queryClient.invalidateQueries({ queryKey: ["subtasks", taskId] });
    },
  });
};

export const useDeleteSubtask = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ id, taskId }: { id: string; taskId: string }) => {
      await api.delete(`/subtasks/${id}`);
      return taskId;
    },
    onSuccess: (taskId) => {
      queryClient.invalidateQueries({ queryKey: ["subtasks", taskId] });
      queryClient.invalidateQueries({ queryKey: ["tasks", taskId] });
      enqueueSnackbar("Subtask deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete subtask", { variant: "error" });
    },
  });
};

// Comments
export const useComments = (taskId: string) => {
  return useQuery({
    queryKey: ["comments", taskId],
    queryFn: async () => {
      const { data } = await api.get<Comment[]>(`/tasks/${taskId}/comments`);
      return data;
    },
    enabled: !!taskId,
    refetchOnMount: "always",
    staleTime: 0,
  });
};

export const useCreateComment = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ taskId, content }: { taskId: string; content: string }) => {
      const { data } = await api.post<Comment>(`/tasks/${taskId}/comments`, { content });
      return { data, taskId };
    },
    onSuccess: ({ taskId }) => {
      queryClient.invalidateQueries({ queryKey: ["comments", taskId] });
      enqueueSnackbar("Comment added", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to add comment", { variant: "error" });
    },
  });
};

export const useDeleteComment = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ id, taskId }: { id: string; taskId: string }) => {
      await api.delete(`/comments/${id}`);
      return taskId;
    },
    onSuccess: (taskId) => {
      queryClient.invalidateQueries({ queryKey: ["comments", taskId] });
      enqueueSnackbar("Comment deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete comment", { variant: "error" });
    },
  });
};

// Attachments
export const useAttachments = (taskId: string) => {
  return useQuery({
    queryKey: ["attachments", taskId],
    queryFn: async () => {
      const { data } = await api.get<Attachment[]>(`/tasks/${taskId}/attachments`);
      return data;
    },
    enabled: !!taskId,
    refetchOnMount: "always",
    staleTime: 0,
  });
};

export const useUploadAttachment = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ taskId, file }: { taskId: string; file: File }) => {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post<Attachment>(`/tasks/${taskId}/attachments`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return { data, taskId };
    },
    onSuccess: ({ taskId }) => {
      queryClient.invalidateQueries({ queryKey: ["attachments", taskId] });
      enqueueSnackbar("File uploaded", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to upload file", { variant: "error" });
    },
  });
};

export const useDeleteAttachment = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ id, taskId }: { id: string; taskId: string }) => {
      await api.delete(`/attachments/${id}`);
      return taskId;
    },
    onSuccess: (taskId) => {
      queryClient.invalidateQueries({ queryKey: ["attachments", taskId] });
      enqueueSnackbar("File deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete file", { variant: "error" });
    },
  });
};

// Activity log
export interface ActivityLogEntry {
  id: string;
  action: string;
  createdAt: string;
  user: { id: string; fullName?: string };
}

export const useActivityLog = (taskId: string) => {
  return useQuery({
    queryKey: ["activity", taskId],
    queryFn: async () => {
      const { data } = await api.get<ActivityLogEntry[]>(`/tasks/${taskId}/activity`);
      return data;
    },
    enabled: !!taskId,
    refetchOnMount: "always",
    staleTime: 0,
  });
};
