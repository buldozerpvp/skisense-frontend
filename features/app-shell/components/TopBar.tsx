"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  IconButton,
  Tooltip,
  Stack,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import { APP_NAME } from "@/features/app-shell/constants";
import { SkiSenseMark } from "@/features/app-shell/components/SkiSenseMark";
import { COLORS, FONT_DISPLAY } from "@/shared/design/tokens";
import { useThemeMode } from "@/features/app-shell/hooks/useThemeMode";
import { AnalyticsPill } from "@/features/app-shell/components/AnalyticsPill";
import { LanguageMenu } from "@/features/app-shell/components/LanguageMenu";

const LOGO_SIZE = 34;

export const TopBar = () => {
  const t = useTranslations("shell");
  const rtl = useLocale() === "he";
  const pathname = usePathname();
  const { mode, toggle } = useThemeMode();

  const isHome = pathname === "/";

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        display: { xs: "none", md: "flex" },
        top: 0,
        bgcolor: "color-mix(in srgb, var(--ss-surface) 82%, transparent)",
        backdropFilter: "blur(10px)",
        color: "text.primary",
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
        <Toolbar disableGutters sx={{ gap: 2, flexWrap: "wrap", py: 1, minHeight: 64 }}>
          <Stack component={Link} href="/" direction="row" spacing={1.25} alignItems="center">
            <SkiSenseMark size={LOGO_SIZE} title={t("logoAlt", { name: APP_NAME })} />
            <Box>
              <Typography
                sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 19, lineHeight: 1.1 }}
              >
                {APP_NAME}
              </Typography>
              <Typography variant="caption" sx={{ color: COLORS.inkFaint, letterSpacing: "0.04em" }}>
                {t("subtitle")}
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1 }}>
            {!isHome && (
              <Button component={Link} href="/" size="small" startIcon={<ArrowBackRoundedIcon sx={rtl ? { transform: "scaleX(-1)" } : undefined} />}>
                {t("allBrands")}
              </Button>
            )}
            <LanguageMenu />
            <AnalyticsPill />
            <Tooltip title={mode === "dark" ? t("themeToLight") : t("themeToDark")}>
              <IconButton
                onClick={toggle}
                size="small"
                aria-label={mode === "dark" ? t("themeToLight") : t("themeToDark")}
                sx={{ color: COLORS.inkMuted, border: "1px solid", borderColor: "divider" }}
              >
                {mode === "dark" ? (
                  <LightModeRoundedIcon fontSize="small" />
                ) : (
                  <DarkModeRoundedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
};
