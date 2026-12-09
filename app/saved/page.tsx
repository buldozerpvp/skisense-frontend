import { Box, Container } from "@mui/material";
import { Responsive } from "@/features/app-shell/components/Responsive";
import { SavedScreen } from "@/features/offers/saved/components/SavedScreen";
import { COLORS, RADIUS } from "@/shared/design/tokens";

const SavedPage = () => {
  return (
    <Responsive
      mobile={<SavedScreen />}
      desktop={
        <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 }, px: { xs: 2, md: 3 } }}>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              bgcolor: `color-mix(in srgb, ${COLORS.surface} 82%, transparent)`,
              border: `1px solid ${COLORS.border}`,
              borderRadius: `${RADIUS.lg}px`,
            }}
          >
            <SavedScreen surface="drawer" />
          </Box>
        </Container>
      }
    />
  );
};

export default SavedPage;
