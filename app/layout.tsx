import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { localeDirection } from "@/i18n/config";
import { Box } from "@mui/material";
import "./globals.css";
import { Providers } from "@/app/providers";
import { TopBar } from "@/features/app-shell/components/TopBar";
import { SiteFooter } from "@/features/app-shell/components/SiteFooter";
import { SkyBackdrop } from "@/features/app-shell/components/SkyBackdrop";
import { APP_NAME } from "@/features/app-shell/constants";
import { FONT_STYLESHEET_HREF, themeVariablesCss } from "@/shared/design/tokens";
import { THEME_INIT_SCRIPT } from "@/features/app-shell/hooks/useThemeMode";
import { ResortCard } from "@/features/resorts/components/ResortCard";

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations("shell");
  return { title: APP_NAME, description: t("tagline") };
};

const RootLayout = async ({ children }: LayoutProps<"/">) => {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={localeDirection(locale)} suppressHydrationWarning>
      <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONT_STYLESHEET_HREF} />
                <style dangerouslySetInnerHTML={{ __html: themeVariablesCss() }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <NextIntlClientProvider>
        <Providers locale={locale}>
          <SkyBackdrop />
          <Box sx={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
            <TopBar />
            <Box component="main" sx={{ flex: 1 }}>
              {children}
            </Box>
            <SiteFooter />
          </Box>
                    <ResortCard />
        </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
};

export default RootLayout;
