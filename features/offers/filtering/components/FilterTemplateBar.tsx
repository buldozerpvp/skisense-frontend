"use client";

import { useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import BookmarkAddOutlinedIcon from "@mui/icons-material/BookmarkAddOutlined";
import type { MRT_ColumnFiltersState, MRT_SortingState } from "material-react-table";
import { useTranslations } from "next-intl";
import type { BuiltInTemplateName, FilterTemplate } from "@/features/offers/filtering/lib/filterTemplates";

interface FilterTemplateBarProps {
  templates: FilterTemplate[];
  activeId: string;
  columnFilters: MRT_ColumnFiltersState;
  sorting: MRT_SortingState;
  onApply: (id: string) => void;
  onSave: (name: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

export const FilterTemplateBar = ({
  templates,
  activeId,
  columnFilters,
  sorting,
  onApply,
  onSave,
  onDelete,
  onClear,
}: FilterTemplateBarProps) => {
  const t = useTranslations("filters");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draftName, setDraftName] = useState("");

  const active = useMemo(() => templates.find((t) => t.id === activeId), [templates, activeId]);
  const hasFilters = columnFilters.length > 0 || sorting.length > 0;

  const commit = () => {
    if (!draftName.trim()) return;
    onSave(draftName);
    setDraftName("");
    setDialogOpen(false);
  };

  return (
    <>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: "wrap", gap: 1 }}>
        <TextField
          select
          size="small"
          label={t("savedView")}
          value={activeId}
          onChange={(e) => onApply(e.target.value)}
          sx={{ minWidth: 260 }}
        >
          <MenuItem value="">
            <em>{t("none")}</em>
          </MenuItem>
          {templates.map((template) => (
            <MenuItem key={template.id} value={template.id}>
              {template.builtIn ? t(`builtIn.${template.name as BuiltInTemplateName}`) : template.name}
            </MenuItem>
          ))}
        </TextField>

        <Tooltip title={t("saveViewTooltip")}>
          <span>
            <Button
              size="small"
              variant="outlined"
              startIcon={<BookmarkAddOutlinedIcon />}
              disabled={!hasFilters}
              onClick={() => setDialogOpen(true)}
            >
              {t("saveView")}
            </Button>
          </span>
        </Tooltip>

        {active && !active.builtIn && (
          <Tooltip title={t("deleteViewTooltip")}>
            <IconButton size="small" onClick={() => onDelete(active.id)} aria-label={t("deleteViewAria")}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}

        {hasFilters && (
          <Button size="small" onClick={onClear}>
            {t("clear")}
          </Button>
        )}
      </Stack>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t("saveDialogTitle")}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            size="small"
            label={t("name")}
            placeholder={t("namePlaceholder")}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            sx={{ mt: 1 }}
            helperText={t("ruleSummary", { filters: columnFilters.length, sorts: sorting.length })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>{t("cancel")}</Button>
          <Button variant="contained" onClick={commit} disabled={!draftName.trim()}>
            {t("save")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
