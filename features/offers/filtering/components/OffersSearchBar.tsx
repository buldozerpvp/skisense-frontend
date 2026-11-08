"use client";

import { useEffect, useState } from "react";
import { Badge, Box, IconButton, InputBase, Stack, Typography } from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import { useTranslations } from "next-intl";
import { COLORS } from "@/shared/design/tokens";
import { TAP } from "@/features/app-shell/components/MobileShell";
import { SEARCH_SETTLE_MS } from "@/features/offers/constants";

export const SearchBar = ({
  value,
  onChange,
  onOpenFilters,
  activeCount,
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  onOpenFilters: () => void;
  activeCount: number;
  placeholder: string;
}) => {
  const t = useTranslations("filters");
  const on = activeCount > 0;
  const [text, setText] = useState(value);
  const [committed, setCommitted] = useState(value);
  if (value !== committed) {
    setCommitted(value);
    setText(value);
  }

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text), SEARCH_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ flex: "0 0 auto", px: 2, py: 1.25, borderBottom: `1px solid ${COLORS.border}` }}
    >
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 40,
          px: 1.5,
          borderRadius: 999,
          border: `1px solid ${text ? COLORS.brand : COLORS.border}`,
          bgcolor: COLORS.surface,
        }}
      >
        <SearchRoundedIcon sx={{ fontSize: 17, color: COLORS.inkFaint }} />
        <InputBase
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={placeholder}
          inputProps={{ "aria-label": placeholder, enterKeyHint: "search" }}
          sx={{ flex: 1, fontSize: 16, color: COLORS.ink }}
        />
        {text && (
          <IconButton
            size="small"
            aria-label={t("clearSearch")}
            onClick={() => {
              setText("");
              onChange("");
            }}
            sx={{ color: COLORS.inkMuted }}
          >
            <CloseRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        )}
      </Stack>

      <Box
        component="button"
        type="button"
        onClick={onOpenFilters}
        aria-label={on ? t("filtersApplied", { count: activeCount }) : t("filters")}
        sx={{
          flexShrink: 0,
          minHeight: 40,
          px: 1.5,
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          borderRadius: 999,
          border: on ? "none" : `1px solid ${COLORS.borderStrong}`,
          bgcolor: on ? COLORS.brand : "transparent",
          color: on ? COLORS.canvas : COLORS.ink,
          fontFamily: "inherit",
          cursor: "pointer",
        }}
      >
        <TuneRoundedIcon sx={{ fontSize: 17 }} />
        {on ? (
          <Badge
            badgeContent={activeCount}
            sx={{
              "& .MuiBadge-badge": {
                position: "static",
                transform: "none",
                bgcolor: COLORS.canvas,
                color: COLORS.brand,
                fontWeight: 700,
              },
            }}
          />
        ) : (
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{t("filters")}</Typography>
        )}
      </Box>
    </Stack>
  );
};

export const FilterChip = ({ label, onClear }: { label: string; onClear: () => void }) => {
  const t = useTranslations("filters");
  return (
    <Box
      component="button"
      type="button"
      onClick={onClear}
      aria-label={t("removeFilter", { label })}
      sx={{
        flexShrink: 0,
        minHeight: 32,
        px: 1.4,
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        borderRadius: 999,
        border: "none",
        bgcolor: COLORS.frost,
        color: COLORS.ink,
        fontSize: 12,
        fontFamily: "inherit",
        cursor: "pointer",
      }}
    >
      <Typography sx={{ fontSize: 12, color: "inherit" }}>{label}</Typography>
      <CloseRoundedIcon sx={{ fontSize: 14, color: COLORS.inkMuted }} />
    </Box>
  );
};

export const ChipRow = ({ children }: { children: React.ReactNode }) => {
  return (
    <Stack
      direction="row"
      spacing={0.9}
      sx={{
        flex: "0 0 auto",
        px: 2,
        py: 1.1,
        overflowX: "auto",
        borderBottom: `1px solid ${COLORS.border}`,
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      {children}
    </Stack>
  );
};

export const CountBar = ({ left, right }: { left: string; right: string }) => {
  return (
    <Stack
      direction="row"
      alignItems="baseline"
      justifyContent="space-between"
      sx={{ flex: "0 0 auto", px: 2, py: 1.1, borderBottom: `1px solid ${COLORS.border}` }}
    >
      <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: COLORS.inkMuted }}>
        {left}
      </Typography>
      <Typography sx={{ fontSize: 11.5, color: COLORS.inkFaint, fontVariantNumeric: "tabular-nums" }}>
        {right}
      </Typography>
    </Stack>
  );
};

export { TAP };
