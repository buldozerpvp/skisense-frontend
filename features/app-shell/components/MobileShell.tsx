"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import TableRowsRoundedIcon from "@mui/icons-material/TableRowsRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import { APP_NAME } from "@/features/app-shell/constants";
import { SkiSenseMark } from "@/features/app-shell/components/SkiSenseMark";
import { COLORS, FONT_DISPLAY, RADIUS } from "@/shared/design/tokens";
import { useThemeMode } from "@/features/app-shell/hooks/useThemeMode";
import { LanguageMenu } from "@/features/app-shell/components/LanguageMenu";
import { useSavedCount } from "@/features/offers/saved/hooks/useSavedOffers";

export const TAP = 44;

export const MobileShell = ({ children }: { children: ReactNode }) => {
  const t = useTranslations("shell");
  const { mode, toggle } = useThemeMode();
  const pathname = usePathname();
  const onAnalytics = pathname === "/analytics";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden", bgcolor: COLORS.canvas }}>
      <Box
        component="header"
        sx={{
          flex: "0 0 auto",
          zIndex: 1100,
          px: 1.75,
          py: 1.1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          bgcolor: "color-mix(in srgb, var(--ss-surface) 88%, transparent)",
          backdropFilter: "blur(10px)",
          borderBottom: `1px solid ${COLORS.border}`,
        }}
      >
        <Stack component={Link} href="/" direction="row" spacing={1} alignItems="center" sx={{ textDecoration: "none" }}>
          <SkiSenseMark size={26} title={t("logoAlt", { name: APP_NAME })} />
          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 16, color: COLORS.ink }}>
            {APP_NAME}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.9} alignItems="center">
          <LanguageMenu compact />
          <Stack
            component={Link}
            href="/analytics"
            direction="row"
            spacing={0.6}
            alignItems="center"
            sx={{
              minHeight: 34,
              px: 1.4,
              borderRadius: 999,
              textDecoration: "none",
              border: onAnalytics ? "none" : `1px solid ${COLORS.borderStrong}`,
              bgcolor: onAnalytics ? COLORS.brand : "transparent",
              color: onAnalytics ? COLORS.canvas : COLORS.ink,
            }}
          >
            <InsightsRoundedIcon sx={{ fontSize: 16 }} />
            <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{t("analytics")}</Typography>
          </Stack>

          <IconButton
            onClick={toggle}
            size="small"
            aria-label={mode === "dark" ? t("themeToLight") : t("themeToDark")}
            sx={{ width: 34, height: 34, color: COLORS.inkMuted, border: `1px solid ${COLORS.border}` }}
          >
            {mode === "dark" ? <LightModeRoundedIcon sx={{ fontSize: 17 }} /> : <DarkModeRoundedIcon sx={{ fontSize: 17 }} />}
          </IconButton>
        </Stack>
      </Box>

      <Box component="main" sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {children}
      </Box>

      <BottomNav pathname={pathname} />
    </Box>
  );
};

const TABS = [
  { href: "/", labelKey: "nav.offers", icon: TableRowsRoundedIcon },
  { href: "/brands", labelKey: "nav.brands", icon: StorefrontRoundedIcon },
  { href: "/saved", labelKey: "nav.saved", icon: FavoriteRoundedIcon },
] as const;

const BottomNav = ({ pathname }: { pathname: string }) => {
  const t = useTranslations("shell");
  const savedCount = useSavedCount();
  return (
    <Box
      component="nav"
      aria-label={t("nav.main")}
      sx={{
        flex: "0 0 auto",
        zIndex: 1100,
        display: "flex",
        gap: 1.25,
        px: 2,
        pt: 1,
        pb: "calc(14px + env(safe-area-inset-bottom))",
        bgcolor: COLORS.canvas,
        borderTop: `1px solid ${COLORS.border}`,
      }}
    >
      {TABS.map(({ href, labelKey, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Stack
            key={href}
            component={Link}
            href={href}
            aria-current={active ? "page" : undefined}
            alignItems="center"
            justifyContent="center"
            spacing={0.1}
            sx={{
              flex: 1,
              minHeight: TAP + 2,
              borderRadius: `${RADIUS.md}px`,
              textDecoration: "none",
              bgcolor: active ? COLORS.frost : "transparent",
              color: active ? COLORS.ink : COLORS.inkMuted,
            }}
          >
            <Box sx={{ position: "relative", display: "flex" }}>
              <Icon sx={{ fontSize: 19, color: href === "/saved" && (active || savedCount > 0) ? COLORS.saved : "inherit" }} />
              {href === "/saved" && savedCount > 0 && (
                <Box
                  component="span"
                  aria-label={t("nav.savedCount", { count: savedCount })}
                  sx={{
                    position: "absolute",
                    top: -6,
                    insetInlineStart: 13,
                    minWidth: 17,
                    height: 17,
                    px: 0.5,
                    borderRadius: `${RADIUS.pill}px`,
                    bgcolor: COLORS.saved,
                    color: COLORS.surface,
                    fontSize: 10.5,
                    fontWeight: 700,
                    lineHeight: "17px",
                    textAlign: "center",
                  }}
                >
                  {savedCount}
                </Box>
              )}
            </Box>
            <Typography sx={{ fontSize: 11, fontWeight: active ? 700 : 600 }}>{t(labelKey)}</Typography>
          </Stack>
        );
      })}
    </Box>
  );
};
