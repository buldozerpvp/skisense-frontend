"use client";

import { Box, Container, Stack, Typography } from "@mui/material";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { COLORS, DURATION, EASING } from "@/shared/design/tokens";
import { TodayStamp } from "@/features/app-shell/components/TodayStamp";
import { APP_NAME } from "@/features/app-shell/constants";

export const Hero = () => {
  const t = useTranslations("shell");
  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        borderBottom: "1px solid",
        borderColor: "divider",
        background: `linear-gradient(170deg, color-mix(in srgb, ${COLORS.frost} 70%, transparent) 0%, color-mix(in srgb, ${COLORS.surface} 55%, transparent) 65%)`,
      }}
    >
      <Box
        aria-hidden
        className="blueprint-grid"
        sx={{
          position: "absolute",
          inset: 0,
          opacity: 0.5,
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.9), transparent 85%)",
        }}
      />

      <Container maxWidth="xl" sx={{ position: "relative", py: { xs: 5, md: 7 }, px: { xs: 2, md: 3 } }}>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.slow, ease: EASING }}
        >
          <Stack
            direction="row"
            alignItems="baseline"
            justifyContent="space-between"
            spacing={2}
            sx={{ mb: 1 }}
          >
            <Typography variant="overline" sx={{ color: COLORS.sky }}>
              {t("hero.overline")}
            </Typography>
            <TodayStamp />
          </Stack>
          <Typography
            variant="h2"
            sx={{ fontSize: { xs: 32, sm: 42, md: 50 }, maxWidth: 760, lineHeight: 1.1 }}
          >
            {t.rich("hero.title", {
              accent: (chunks) => (
                <Box component="span" sx={{ color: COLORS.sky }}>
                  {chunks}
                </Box>
              ),
            })}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 2, maxWidth: 560, fontSize: { xs: 15, md: 17 } }}
          >
            {t("hero.lead", { name: APP_NAME })}
          </Typography>
        </motion.div>
      </Container>
    </Box>
  );
};
