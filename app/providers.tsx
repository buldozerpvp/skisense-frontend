"use client";

import { useMemo, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { makeQueryClient } from "@/features/prices/lib/queryClient";
import { buildTheme } from "@/shared/design/theme";
import { ThemeModeProvider, useThemeMode } from "@/features/app-shell/hooks/useThemeMode";
import { localeDirection, type AppLocale } from "@/i18n/config";
import { setFormatLocale } from "@/i18n/formatLocale";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";

const LTR_CACHE = { key: "mui" };
const RTL_CACHE = { key: "muirtl", stylisPlugins: [prefixer, rtlPlugin] };

export const Providers = ({ locale, children }: { locale: AppLocale; children: React.ReactNode }) => {
  setFormatLocale(locale);
  return (
    <ThemeModeProvider>
      <ThemedProviders locale={locale}>{children}</ThemedProviders>
    </ThemeModeProvider>
  );
};

const ThemedProviders = ({ locale, children }: { locale: AppLocale; children: React.ReactNode }) => {
  const { mode } = useThemeMode();
  const [queryClient] = useState(() => makeQueryClient());
  const direction = localeDirection(locale);
  const theme = useMemo(() => buildTheme(mode, direction), [mode, direction]);

  return (
    <AppRouterCacheProvider options={direction === "rtl" ? RTL_CACHE : LTR_CACHE}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          {children}
          <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
};
