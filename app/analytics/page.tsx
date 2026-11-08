import { getTranslations } from "next-intl/server";
import { Box, Container } from "@mui/material";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import { SectionHeading } from "@/features/app-shell/components/SectionHeading";
import { Responsive } from "@/features/app-shell/components/Responsive";
import { AnalyticsPane } from "@/features/analytics/components/AnalyticsPane";

const AnalyticsPage = async () => {
  const t = await getTranslations("shell");
  return (
    <Responsive
      mobile={
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            px: 2,
            py: 2,
            WebkitOverflowScrolling: "touch",
          }}
        >
          <AnalyticsPane />
        </Box>
      }
      desktop={
        <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 }, px: { xs: 2, md: 3 } }}>
          <Box component="section">
            <SectionHeading
              icon={<InsightsRoundedIcon fontSize="small" />}
              title={t("analyticsPage.title")}
              subtitle={t("analyticsPage.subtitle")}
            />
            <AnalyticsPane />
          </Box>
        </Container>
      }
    />
  );
};

export default AnalyticsPage;
