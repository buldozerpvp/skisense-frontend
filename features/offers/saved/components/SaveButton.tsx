"use client";

import { useTranslations } from "next-intl";
import { Box } from "@mui/material";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import { COLORS } from "@/shared/design/tokens";
import { useIsSaved, useLoadSavedOffers, useSavedOffers } from "@/features/offers/saved/hooks/useSavedOffers";
import { SAVE_BUTTON_PX } from "@/features/offers/saved/constants";
import type { Offer } from "@/features/offers/lib/offerModel";

export const SaveButton = ({ offer, outlined = false }: { offer: Offer; outlined?: boolean }) => {
  const t = useTranslations("offers");
  useLoadSavedOffers();
  const saved = useIsSaved(offer.key);
  const Icon = saved ? FavoriteRoundedIcon : FavoriteBorderRoundedIcon;

  return (
    <Box
      component="button"
      type="button"
      aria-pressed={saved}
      aria-label={saved ? t("saved.unsave") : t("saved.save")}
      title={saved ? t("saved.unsave") : t("saved.save")}
      onClick={(event: React.MouseEvent) => {
        event.stopPropagation();
        useSavedOffers.getState().toggle(offer);
      }}
      onKeyDown={(event: React.KeyboardEvent) => event.stopPropagation()}
      sx={{
        flex: "none",
        width: SAVE_BUTTON_PX,
        height: SAVE_BUTTON_PX,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        p: 0,
        borderRadius: "50%",
        border: outlined ? `1px solid ${COLORS.borderStrong}` : "none",
        bgcolor: "transparent",
        color: saved ? COLORS.saved : COLORS.inkMuted,
        cursor: "pointer",
        fontFamily: "inherit",
        "&::after": { content: '""', position: "absolute", inset: -4 },
        "& svg": { transition: "transform 160ms ease" },
        "&:active svg": { transform: "scale(1.25)" },
        "&:focus-visible": { outline: `2px solid ${COLORS.saved}`, outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": { "& svg": { transition: "none" } },
      }}
    >
      <Icon sx={{ fontSize: 21 }} />
    </Box>
  );
};
