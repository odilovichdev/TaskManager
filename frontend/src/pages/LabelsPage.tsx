import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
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
  IconButton,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import { useLabels, useCreateLabel, useUpdateLabel, useDeleteLabel } from "../api/hooks/useLabels";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { PageHeader } from "../components/common/PageHeader";
import { usePermissions } from "../hooks/usePermissions";
import type { Label } from "../types";

const PRESET_COLORS = [
  "#0369A1", "#7C3AED", "#DB2777", "#059669", "#D97706", "#DC2626",
  "#0F172A", "#334155", "#0EA5E9", "#10B981", "#F59E0B", "#8B5CF6",
];

const schema = z.object({
  name: z.string().min(1, "Label name is required"),
});

type LabelForm = z.infer<typeof schema>;

const LabelsPage = () => {
  const { t } = useTranslation();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Label | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Label | null>(null);
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [editColor, setEditColor] = useState(PRESET_COLORS[0]);

  const { data: labels, isLoading } = useLabels();
  const createLabel = useCreateLabel();
  const updateLabel = useUpdateLabel();
  const deleteLabel = useDeleteLabel();
  const { can } = usePermissions();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LabelForm>({ resolver: zodResolver(schema) });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    setValue: setEditValue,
    formState: { errors: editErrors },
  } = useForm<LabelForm>({ resolver: zodResolver(schema) });

  const handleCreate = (data: LabelForm) => {
    createLabel.mutate(
      { name: data.name, color: selectedColor },
      {
        onSuccess: () => {
          setCreateOpen(false);
          reset();
          setSelectedColor(PRESET_COLORS[0]);
        },
      }
    );
  };

  const handleEdit = (data: LabelForm) => {
    if (editTarget) {
      updateLabel.mutate(
        { id: editTarget.id, name: data.name, color: editColor },
        {
          onSuccess: () => {
            setEditTarget(null);
            resetEdit();
          },
        }
      );
    }
  };

  const openEdit = (label: Label) => {
    setEditTarget(label);
    setEditValue("name", label.name);
    setEditColor(label.color);
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteLabel.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
    }
  };

  const ColorPicker = ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (c: string) => void;
  }) => (
    <Box>
      <Typography sx={{ fontWeight: 500, fontSize: "0.875rem", mb: 1, color: "text.secondary" }}>
        {t("labels.color")}
      </Typography>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
        {PRESET_COLORS.map((color) => (
          <Box
            key={color}
            onClick={() => onChange(color)}
            sx={{
              width: 28,
              height: 28,
              borderRadius: 1.5,
              bgcolor: color,
              cursor: "pointer",
              border: value === color ? `3px solid #fff` : "3px solid transparent",
              outline: value === color ? `2px solid ${color}` : "none",
              transition: "all 150ms ease",
              "&:hover": { transform: "scale(1.1)" },
            }}
          />
        ))}
      </Box>
      <TextField
        value={value}
        onChange={(e) => onChange(e.target.value)}
        label="Custom hex color"
        size="small"
        fullWidth
        placeholder="#000000"
        sx={{ "& .MuiOutlinedInput-root": { height: 40 } }}
        slotProps={{
          input: {
            startAdornment: (
              <Box
                sx={{
                  width: 20,
                  height: 20,
                  borderRadius: 1,
                  bgcolor: value,
                  mr: 1,
                  flexShrink: 0,
                  border: "1px solid rgba(0,0,0,0.1)",
                }}
              />
            ),
          },
        }}
      />
    </Box>
  );

  return (
    <Box>
      <PageHeader
        title={t("labels.title")}
        subtitle={t("labels.subtitle")}
        action={
          can("label:create") ? (
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{ cursor: "pointer" }}
            >
              {t("labels.newLabel")}
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent sx={{ p: 3 }}>
          {isLoading ? (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} variant="rectangular" width={100} height={30} sx={{ borderRadius: 2 }} />
              ))}
            </Box>
          ) : labels && labels.length > 0 ? (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
              {labels.map((label) => (
                <Box
                  key={label.id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 2,
                    bgcolor: `${label.color}15`,
                    border: `1.5px solid ${label.color}40`,
                    transition: "all 150ms ease",
                    "&:hover .label-actions": { opacity: 1 },
                  }}
                >
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor: label.color,
                      flexShrink: 0,
                    }}
                  />
                  <Typography
                    sx={{
                      fontWeight: 600,
                      fontSize: "0.8125rem",
                      color: label.color,
                      userSelect: "none",
                    }}
                  >
                    {label.name}
                  </Typography>
                  <Box
                    className="label-actions"
                    sx={{ display: "flex", gap: 0.25, opacity: 0, transition: "opacity 150ms ease" }}
                  >
                    {can("label:update") && (
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => openEdit(label)}
                          sx={{
                            cursor: "pointer",
                            width: 22,
                            height: 22,
                            color: label.color,
                            opacity: 0.7,
                            "&:hover": { opacity: 1 },
                          }}
                        >
                          <EditRoundedIcon sx={{ fontSize: 13 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                    {can("label:delete") && (
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          onClick={() => setDeleteTarget(label)}
                          sx={{
                            cursor: "pointer",
                            width: 22,
                            height: 22,
                            color: "error.main",
                            opacity: 0.7,
                            "&:hover": { opacity: 1 },
                          }}
                        >
                          <DeleteRoundedIcon sx={{ fontSize: 13 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Box>
              ))}
            </Box>
          ) : (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <Typography sx={{ color: "text.secondary", mb: 1.5 }}>{t("labels.noLabels")}</Typography>
              {can("label:create") && (
                <Button
                  variant="outlined"
                  startIcon={<AddRoundedIcon />}
                  onClick={() => setCreateOpen(true)}
                  sx={{ cursor: "pointer" }}
                >
                  {t("labels.newLabel")}
                </Button>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Usage summary */}
      {labels && labels.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, color: "text.primary", mb: 2 }}>
            {t("labels.allLabels")}
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {labels.map((label) => (
              <Chip
                key={label.id}
                label={label.name}
                sx={{
                  bgcolor: `${label.color}20`,
                  color: label.color,
                  fontWeight: 600,
                  fontSize: "0.8125rem",
                  height: 32,
                  border: `1px solid ${label.color}40`,
                }}
              />
            ))}
          </Box>
        </Box>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t("labels.newLabel")}</DialogTitle>
        <DialogContent>
          <Box component="form" id="create-label-form" onSubmit={handleSubmit(handleCreate)} noValidate>
            <TextField
              {...register("name")}
              label={t("labels.labelName")}
              fullWidth
              error={!!errors.name}
              helperText={errors.name?.message}
              sx={{ mt: 1, mb: 2.5 }}
            />
            <ColorPicker value={selectedColor} onChange={setSelectedColor} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            variant="outlined"
            onClick={() => { setCreateOpen(false); reset(); }}
            sx={{ cursor: "pointer" }}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-label-form"
            variant="contained"
            disabled={createLabel.isPending}
            sx={{ cursor: "pointer" }}
          >
            {createLabel.isPending ? <CircularProgress size={18} /> : t("common.create")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{t("labels.editLabel")}</DialogTitle>
        <DialogContent>
          <Box component="form" id="edit-label-form" onSubmit={handleEditSubmit(handleEdit)} noValidate>
            <TextField
              {...registerEdit("name")}
              label={t("labels.labelName")}
              fullWidth
              error={!!editErrors.name}
              helperText={editErrors.name?.message}
              sx={{ mt: 1, mb: 2.5 }}
            />
            <ColorPicker value={editColor} onChange={setEditColor} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            variant="outlined"
            onClick={() => { setEditTarget(null); resetEdit(); }}
            sx={{ cursor: "pointer" }}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="edit-label-form"
            variant="contained"
            disabled={updateLabel.isPending}
            sx={{ cursor: "pointer" }}
          >
            {updateLabel.isPending ? <CircularProgress size={18} /> : t("common.save")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t("labels.deleteLabel")}
        message={t("labels.deleteConfirm", { name: deleteTarget?.name ?? "" })}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        loading={deleteLabel.isPending}
      />
    </Box>
  );
};

export default LabelsPage;
