import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import api from "../axios";
import type { Project } from "../../types";

export const useProjects = () => {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data } = await api.get<Project[]>("/projects");
      return data;
    },
  });
};

export const useProject = (id: string) => {
  return useQuery({
    queryKey: ["projects", id],
    queryFn: async () => {
      const { data } = await api.get<Project>(`/projects/${id}`);
      return data;
    },
    enabled: !!id,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      description?: string;
      color?: string;
    }) => {
      const { data } = await api.post<Project>("/projects", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      enqueueSnackbar("Project created successfully", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to create project", { variant: "error" });
    },
  });
};

export const useUpdateProject = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      description?: string;
      color?: string;
      status?: string;
    }) => {
      const { data } = await api.patch<Project>(`/projects/${id}`, payload);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["projects", variables.id] });
      enqueueSnackbar("Project updated", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to update project", { variant: "error" });
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      enqueueSnackbar("Project deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete project", { variant: "error" });
    },
  });
};
