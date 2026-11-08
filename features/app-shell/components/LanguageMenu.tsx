"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Box, ListItemIcon, ListItemText, Menu, MenuItem, Typography } from "@mui/material";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { COLORS } from "@/shared/design/tokens";
import {
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_S,
  LOCALE_NAMES,
  LOCALE_SHORT,
  localeDirection,
  type AppLocale,
} from "@/i18n/config";

export const chooseLocale = (locale: AppLocale): void => {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_S}; samesite=lax`;
  window.location.reload();
};

export const LanguageMenu = ({ compact = false }: { compact?: boolean }) => {
  const t = useTranslations("common");
  const current = useLocale();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const pick = (locale: AppLocale) => {
    setAnchor(null);
    if (locale !== current) chooseLocale(locale);
  };

  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={(event: React.MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)}
        aria-label={t("language")}
        aria-haspopup="menu"
        aria-expanded={anchor ? "true" : undefined}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.6,
          height: 34,
          px: compact ? 1.1 : 1.2,
          borderRadius: 999,
          cursor: "pointer",
          font: "inherit",
          border: "1px solid",
          borderColor: compact ? COLORS.borderStrong : "divider",
          bgcolor: anchor ? COLORS.frost : "transparent",
          color: compact ? COLORS.ink : COLORS.inkMuted,
          transition: "background-color 200ms ease, border-color 200ms ease, color 200ms ease",
          "& .ss-lang-icon": { transition: "transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)" },
          "&:hover, &:focus-visible": {
            bgcolor: COLORS.frost,
            borderColor: COLORS.brand,
            color: COLORS.brand,
            "& .ss-lang-icon": { transform: "rotate(-12deg) scale(1.1)" },
          },
          "@media (prefers-reduced-motion: reduce)": { "&, & *": { transition: "none" } },
        }}
      >
        <TranslateRoundedIcon className="ss-lang-icon" sx={{ fontSize: compact ? 16 : 17 }} />
        <Typography component="span" sx={{ fontSize: compact ? 12.5 : 13, fontWeight: 700, lineHeight: 1 }}>
          {LOCALE_SHORT[current]}
        </Typography>
      </Box>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { mt: 0.75, minWidth: 180 } } }}
      >
        {LOCALES.map((locale) => (
          <MenuItem key={locale} selected={locale === current} onClick={() => pick(locale)}>
            <ListItemIcon sx={{ color: COLORS.brand }}>
              {locale === current ? <CheckRoundedIcon fontSize="small" /> : null}
            </ListItemIcon>
            <ListItemText
              primary={LOCALE_NAMES[locale]}
              slotProps={{ primary: { dir: localeDirection(locale), sx: { fontWeight: 600, fontSize: 14 } } }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
