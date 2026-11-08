"use client";

import { memo, useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Divider,
  ListItemText,
  ListSubheader,
  MenuItem,
  Select,
  TextField,
  Typography,
  type SelectChangeEvent,
} from "@mui/material";
import type { MRT_Column, MRT_RowData } from "material-react-table";
import { useTranslations } from "next-intl";
import { matchesQuery } from "@/features/offers/lib/offerSearch";
import { OPTIONS_BEFORE_A_SEARCH_BOX_HELPS } from "@/features/offers/filtering/constants";

const swallowTypeAhead = (event: { key: string; stopPropagation: () => void }) => {
  if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation();
};

export interface MultiSelectOption {
  label: string;
  value: string;
}

export const MultiSelectFilter = <T extends MRT_RowData,>({
  column,
  options,
  searchThreshold = OPTIONS_BEFORE_A_SEARCH_BOX_HELPS,
}: {
  column: MRT_Column<T>;
  options: MultiSelectOption[];
  searchThreshold?: number;
  value?: unknown;
}) => {
  const t = useTranslations("filters");
  const raw = column.getFilterValue() as string[] | undefined;
  const selected = raw ?? options.map((o) => o.value);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const visible = useMemo(() => {
    const query = search.trim();
    if (!query) return options;
    return options.filter((o) => matchesQuery(query, o.label));
  }, [options, search]);

  const handleChange = (event: SelectChangeEvent<string[]>) => {
    const next = event.target.value as string[];
    column.setFilterValue(next.length === options.length ? undefined : next);
  };

  const summary =
    selected.length === options.length
      ? t("all")
      : selected.length === 0
        ? t("none")
        : selected.length === 1
          ? (options.find((o) => o.value === selected[0])?.label ?? t("oneSelected"))
          : t("nOfTotal", { selected: selected.length, total: options.length });

  return (
    <Select
      multiple
      displayEmpty
      size="small"
      variant="standard"
      value={selected}
      onChange={handleChange}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      renderValue={() => (
        <Typography variant="body2" color={selected.length ? "text.primary" : "text.secondary"} noWrap>
          {summary}
        </Typography>
      )}
      MenuProps={{ PaperProps: { sx: { maxHeight: 360 } }, autoFocus: false }}
      sx={{ width: "100%", fontSize: 13 }}
    >
      <ListSubheader
        sx={{ display: "flex", gap: 1, px: 1.5, py: 1, lineHeight: 1 }}
        onKeyDown={swallowTypeAhead}
      >
        <Button
          size="small"
          variant={selected.length === options.length ? "contained" : "outlined"}
          sx={{ flex: 1, py: 0.1 }}
          data-testid="filter-all"
          onClick={() => column.setFilterValue(undefined)}
        >
          {t("all")}
        </Button>
        <Button
          size="small"
          variant={selected.length === 0 ? "contained" : "outlined"}
          sx={{ flex: 1, py: 0.1 }}
          data-testid="filter-none"
          onClick={() => column.setFilterValue([])}
        >
          {t("none")}
        </Button>
      </ListSubheader>

      {options.length > searchThreshold && (
        <ListSubheader sx={{ px: 1.5, pb: 1, lineHeight: 1 }} onKeyDown={swallowTypeAhead}>
          <TextField
            size="small"
            fullWidth
            placeholder={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </ListSubheader>
      )}

      <Divider />

      {open && visible.map((option) => (
        <MenuItem key={option.value} value={option.value} dense>
          <Checkbox size="small" checked={selected.includes(option.value)} sx={{ py: 0.25 }} />
          <ListItemText primary={option.label} primaryTypographyProps={{ fontSize: 13 }} />
        </MenuItem>
      ))}

      {open && visible.length === 0 && (
        <MenuItem disabled dense>
          <ListItemText primary={t("noMatches")} primaryTypographyProps={{ fontSize: 13 }} />
        </MenuItem>
      )}
    </Select>
  );
};

export const isOneOf = (value: string | undefined, selected: unknown): boolean => {
  if (selected === undefined || selected === null) return true;
  const list = selected as string[];
  if (!Array.isArray(list)) return true;
  return value !== undefined && list.includes(value);
};

export const MemoMultiSelectFilter = memo(MultiSelectFilter) as typeof MultiSelectFilter;
