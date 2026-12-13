"use client";

import { useState, type ReactNode } from "react";
import { Box, Stack, Typography } from "@mui/material";
import BookmarkRoundedIcon from "@mui/icons-material/BookmarkRounded";
import BookmarkAddOutlinedIcon from "@mui/icons-material/BookmarkAddOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { useTranslations } from "next-intl";
import { COLORS, RADIUS } from "@/shared/design/tokens";
import { DEFAULT_FILTERS } from "@/features/offers/constants";
import type { OfferFilters } from "@/features/offers/lib/offerModel";
import { useOfferFilters } from "@/features/offers/hooks/useOfferFilters";
import { useFilterPresets, useLoadFilterPresets } from "@/features/offers/filtering/hooks/useFilterPresets";
import {
  presetFilters,
  presetMatches,
  type FilterPreset,
} from "@/features/offers/filtering/lib/filterPresets";
import { FILTER_PRESET_NAME_MAX } from "@/features/offers/filtering/constants";

const DEFAULT_PRESET: FilterPreset = { id: "builtin:default", name: "default", filters: presetFilters(DEFAULT_FILTERS) };

const PresetChip = ({
  label,
  icon,
  on,
  onApply,
  onRemove,
  removeLabel,
}: {
  label: string;
  icon: ReactNode;
  on: boolean;
  onApply: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}) => (
  <Stack
    direction="row"
    alignItems="center"
    sx={{
      flex: "none",
      minHeight: 40,
      borderRadius: `${RADIUS.pill}px`,
      border: `1px solid ${on ? COLORS.brand : COLORS.borderStrong}`,
      bgcolor: on ? COLORS.brand : "transparent",
      color: on ? COLORS.canvas : COLORS.ink,
      transition: "background-color 120ms ease, color 120ms ease",
    }}
  >
    <Box
      component="button"
      type="button"
      aria-pressed={on}
      onClick={onApply}
      sx={{
        minHeight: 40,
        paddingInlineStart: "11px",
        paddingInlineEnd: onRemove ? "4px" : "13px",
        display: "inline-flex",
        alignItems: "center",
        gap: 0.6,
        border: "none",
        bgcolor: "transparent",
        color: "inherit",
        fontSize: 12.5,
        fontWeight: on ? 700 : 600,
        fontFamily: "inherit",
        whiteSpace: "nowrap",
        cursor: "pointer",
      }}
    >
      {icon}
      {label}
    </Box>
    {onRemove && (
      <Box
        component="button"
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        sx={{
          width: 34,
          minHeight: 40,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          border: "none",
          bgcolor: "transparent",
          color: "inherit",
          opacity: 0.7,
          cursor: "pointer",
        }}
      >
        <CloseRoundedIcon sx={{ fontSize: 16 }} />
      </Box>
    )}
  </Stack>
);

const SaveForm = ({ filters, onDone }: { filters: OfferFilters; onDone: () => void }) => {
  const t = useTranslations("filters");
  const [name, setName] = useState("");
  const commit = () => {
    if (useFilterPresets.getState().save(name, filters)) onDone();
  };
  return (
    <Stack
      component="form"
      direction="row"
      spacing={1}
      onSubmit={(event: React.FormEvent) => {
        event.preventDefault();
        commit();
      }}
      sx={{ mt: 1.25 }}
    >
      <Box
        component="input"
        autoFocus
        enterKeyHint="done"
        maxLength={FILTER_PRESET_NAME_MAX}
        aria-label={t("presets.name")}
        placeholder={t("presets.namePlaceholder")}
        value={name}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 44,
          px: 1.5,
          borderRadius: `${RADIUS.pill}px`,
          border: `1px solid ${COLORS.borderStrong}`,
          bgcolor: "transparent",
          color: COLORS.ink,
          fontSize: 16,
          fontFamily: "inherit",
          "&:focus": { outline: `2px solid ${COLORS.brand}`, outlineOffset: 1 },
        }}
      />
      <Box
        component="button"
        type="submit"
        disabled={!name.trim()}
        sx={{
          flex: "none",
          minHeight: 44,
          px: 2,
          borderRadius: `${RADIUS.pill}px`,
          border: "none",
          bgcolor: COLORS.brand,
          color: COLORS.canvas,
          fontSize: 13.5,
          fontWeight: 700,
          fontFamily: "inherit",
          cursor: "pointer",
          "&:disabled": { opacity: 0.45, cursor: "default" },
        }}
      >
        {t("presets.saveAction")}
      </Box>
      <Box
        component="button"
        type="button"
        onClick={onDone}
        sx={{
          flex: "none",
          minHeight: 44,
          px: 1.25,
          border: "none",
          bgcolor: "transparent",
          color: COLORS.inkMuted,
          fontSize: 13.5,
          fontWeight: 600,
          fontFamily: "inherit",
          cursor: "pointer",
        }}
      >
        {t("cancel")}
      </Box>
    </Stack>
  );
};

export const FilterPresets = ({ filters }: { filters: OfferFilters }) => {
  const t = useTranslations("filters");
  useLoadFilterPresets();
  const presets = useFilterPresets((state) => state.presets);
  const set = useOfferFilters((state) => state.set);
  const [saving, setSaving] = useState(false);

  const atDefaults = presetMatches(DEFAULT_PRESET, filters);
  const alreadySaved = presets.some((preset) => presetMatches(preset, filters));
  const canSave = !atDefaults && !alreadySaved;
  const apply = (preset: FilterPreset) => set(presetMatches(preset, filters) ? DEFAULT_PRESET.filters : preset.filters);

  return (
    <Box sx={{ py: 1.6, borderBottom: `1px solid ${COLORS.border}` }}>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.1 }}>
        <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: COLORS.inkMuted }}>
          {t("presets.title")}
        </Typography>
        {presets.length > 0 && (
          <Typography sx={{ fontSize: 11.5, color: COLORS.inkFaint }}>{t("presets.savedCount", { count: presets.length })}</Typography>
        )}
      </Stack>

      {presets.length === 0 && (
        <Typography sx={{ fontSize: 12.5, color: COLORS.inkMuted, lineHeight: 1.5 }}>{t("presets.empty")}</Typography>
      )}

      <Stack
        direction="row"
        spacing={0.9}
        sx={{
          overflowX: "auto",
          mx: -2.25,
          px: 2.25,
          pb: 0.25,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {presets.map((preset) => (
          <PresetChip
            key={preset.id}
            label={preset.name}
            icon={<BookmarkRoundedIcon aria-hidden sx={{ fontSize: 16 }} />}
            on={presetMatches(preset, filters)}
            onApply={() => apply(preset)}
            onRemove={() => useFilterPresets.getState().remove(preset.id)}
            removeLabel={t("presets.deleteAria", { name: preset.name })}
          />
        ))}
      </Stack>

      {saving ? (
        <SaveForm filters={filters} onDone={() => setSaving(false)} />
      ) : (
        <Box
          component="button"
          type="button"
          disabled={!canSave}
          onClick={() => setSaving(true)}
          sx={{
            mt: 1.25,
            width: "100%",
            minHeight: 44,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.75,
            borderRadius: `${RADIUS.pill}px`,
            border: `1.5px dashed ${canSave ? COLORS.brand : COLORS.borderStrong}`,
            bgcolor: "transparent",
            color: canSave ? COLORS.brand : COLORS.inkFaint,
            fontSize: 13.5,
            fontWeight: 700,
            fontFamily: "inherit",
            cursor: canSave ? "pointer" : "default",
          }}
        >
          <BookmarkAddOutlinedIcon aria-hidden sx={{ fontSize: 18 }} />
          {alreadySaved ? t("presets.alreadySaved") : atDefaults ? t("presets.pickFirst") : t("presets.save")}
        </Box>
      )}
    </Box>
  );
};
