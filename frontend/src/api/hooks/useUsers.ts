import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import api from "../axios";
import type { User } from "../../types";

export const useUsers = () => {
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const { data } = await api.get<User[]>("/users");
      return data;
    },
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (payload: {
      email: string;
      password: string;
      fullName?: string;
      roleId: string;
    }) => {
      const { data } = await api.post<User>("/users", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      enqueueSnackbar("User created successfully", { variant: "success" });
    },
    onError: (error: unknown) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to create user";
      enqueueSnackbar(msg, { variant: "error" });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: string;
      fullName?: string;
      email?: string;
      roleId?: string;
      isActive?: boolean;
    }) => {
      const { data } = await api.patch<User>(`/users/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      enqueueSnackbar("User updated", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to update user", { variant: "error" });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      enqueueSnackbar("User deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete user", { variant: "error" });
    },
  });
};
