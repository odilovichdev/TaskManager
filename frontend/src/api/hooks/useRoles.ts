import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import api from "../axios";
import type { Role } from "../../types";

export const useRoles = () => {
  return useQuery({
    queryKey: ["roles"],
    queryFn: async () => {
      const { data } = await api.get<Role[]>("/roles");
      return data;
    },
  });
};

export const useCreateRole = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      description?: string;
      permissions: string[];
    }) => {
      const { data } = await api.post<Role>("/roles", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      enqueueSnackbar("Role created successfully", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to create role", { variant: "error" });
    },
  });
};

export const useUpdateRole = () => {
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
      permissions?: string[];
    }) => {
      const { data } = await api.patch<Role>(`/roles/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      enqueueSnackbar("Role updated", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to update role", { variant: "error" });
    },
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/roles/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      enqueueSnackbar("Role deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete role", { variant: "error" });
    },
  });
};
