import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import api from "../axios";
import type { Label } from "../../types";

export const useLabels = () => {
  return useQuery({
    queryKey: ["labels"],
    queryFn: async () => {
      const { data } = await api.get<Label[]>("/labels");
      return data;
    },
  });
};

export const useCreateLabel = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (payload: { name: string; color: string }) => {
      const { data } = await api.post<Label>("/labels", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labels"] });
      enqueueSnackbar("Label created", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to create label", { variant: "error" });
    },
  });
};

export const useUpdateLabel = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async ({ id, ...payload }: { id: string; name?: string; color?: string }) => {
      const { data } = await api.patch<Label>(`/labels/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labels"] });
      enqueueSnackbar("Label updated", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to update label", { variant: "error" });
    },
  });
};

export const useDeleteLabel = () => {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/labels/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labels"] });
      enqueueSnackbar("Label deleted", { variant: "success" });
    },
    onError: () => {
      enqueueSnackbar("Failed to delete label", { variant: "error" });
    },
  });
};
