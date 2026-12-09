"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Box, Stack, Typography } from "@mui/material";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import { COLORS, FONT_DISPLAY, RADIUS } from "@/shared/design/tokens";
import { eur } from "@/shared/format/formatters";
import { shortDeparture, type Offer } from "@/features/offers/lib/offerModel";
import { useOffersData } from "@/features/offers/hooks/useOffersData";
import { OfferRow, OfferRowSkeleton } from "@/features/offers/components/OfferRow";
import { OfferPanel, type OfferPanelSurface } from "@/features/offers/offer-detail/components/OfferPanel";
import { usePreloadOfferPanel } from "@/features/offers/offer-detail/hooks/usePreloadOfferPanel";
import { useLoadSavedOffers, useSavedOffers } from "@/features/offers/saved/hooks/useSavedOffers";
import { savedEntries, type SavedEntry } from "@/features/offers/saved/lib/savedOffers";

const SinceSaved = ({ entry }: { entry: SavedEntry }) => {
  const t = useTranslations("offers");
  const difference = entry.sinceSaved;
  if (difference === null) {
    return <Typography sx={{ fontSize: 11.5, color: COLORS.inkMuted }}>{t("saved.sameSince")}</Typography>;
  }
  const cheaper = difference < 0;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 22,
        px: 1,
        borderRadius: `${RADIUS.pill}px`,
        bgcolor: cheaper ? COLORS.positiveSoft : COLORS.negativeSoft,
        color: cheaper ? COLORS.positive : COLORS.negative,
        fontSize: 11.5,
        fontWeight: 700,
      }}
    >
      {cheaper
        ? t("saved.cheaperSince", { amount: eur(Math.abs(difference)) })
        : t("saved.dearerSince", { amount: eur(Math.abs(difference)) })}
    </Box>
  );
};

const GoneRow = ({ entry, alt }: { entry: SavedEntry; alt: boolean }) => {
  const t = useTranslations("offers");
  const { saved } = entry;
  const nights = saved.nights ? ` · ${t("units.nightsShort", { count: saved.nights })}` : "";
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      sx={{ px: 2, py: 1.4, borderBottom: `1px solid ${COLORS.border}`, bgcolor: alt ? COLORS.surface : "transparent" }}
    >
      <Box sx={{ flex: 1, minWidth: 0, opacity: 0.7 }}>
        <Typography noWrap sx={{ fontSize: 14.5, fontWeight: 700, color: COLORS.ink, lineHeight: 1.3 }}>
          {saved.hotel ?? saved.brandName}
        </Typography>
        <Typography noWrap sx={{ fontSize: 12.5, color: COLORS.inkMuted }}>
          {saved.resort} · {saved.brandName}
        </Typography>
        <Typography noWrap sx={{ fontSize: 11.5, color: COLORS.inkMuted }}>
          {shortDeparture(saved.departure)}
          {nights} · {t("saved.wasPrice", { price: eur(saved.total) })}
        </Typography>
        <Typography sx={{ mt: 0.4, fontSize: 11.5, fontWeight: 700, color: COLORS.inkMuted }}>{t("saved.gone")}</Typography>
      </Box>
      <Box
        component="button"
        type="button"
        onClick={() => useSavedOffers.getState().remove(entry.id)}
        sx={{
          flex: "none",
          minHeight: 40,
          px: 1.6,
          borderRadius: `${RADIUS.pill}px`,
          border: `1px solid ${COLORS.borderStrong}`,
          bgcolor: "transparent",
          color: COLORS.ink,
          fontSize: 13,
          fontWeight: 600,
          fontFamily: "inherit",
          cursor: "pointer",
        }}
      >
        {t("saved.remove")}
      </Box>
    </Stack>
  );
};

const EmptySaved = () => {
  const t = useTranslations("offers");
  return (
    <Stack alignItems="center" spacing={1.2} sx={{ px: 3, py: 6, textAlign: "center" }}>
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: COLORS.savedSoft,
          color: COLORS.saved,
        }}
      >
        <FavoriteBorderRoundedIcon sx={{ fontSize: 28 }} />
      </Box>
      <Typography sx={{ fontFamily: FONT_DISPLAY, fontSize: 18, fontWeight: 800, color: COLORS.ink }}>{t("saved.empty")}</Typography>
      <Typography sx={{ fontSize: 13.5, color: COLORS.inkMuted, lineHeight: 1.6, maxWidth: 300 }}>{t("saved.emptyHint")}</Typography>
      <Box
        component={Link}
        href="/"
        sx={{
          mt: 1,
          minHeight: 44,
          px: 2.5,
          display: "inline-flex",
          alignItems: "center",
          borderRadius: `${RADIUS.pill}px`,
          bgcolor: COLORS.brand,
          color: COLORS.canvas,
          fontSize: 14,
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        {t("saved.browse")}
      </Box>
    </Stack>
  );
};

export const SavedScreen = ({ surface = "sheet" }: { surface?: OfferPanelSurface }) => {
  const t = useTranslations("offers");
  const { all, isLoading } = useOffersData();
  useLoadSavedOffers();
  const loaded = useSavedOffers((state) => state.loaded);
  const saved = useSavedOffers((state) => state.saved);
  const [open, setOpen] = useState<Offer | null>(null);
  usePreloadOfferPanel();

  const entries = useMemo(() => savedEntries(saved, all), [saved, all]);
  const waiting = !loaded || (isLoading && entries.length > 0);

  return (
    <>
      <Box sx={{ flex: "0 0 auto", px: 2, pt: 2, pb: 1.5, borderBottom: `1px solid ${COLORS.border}` }}>
        <Typography component="h1" sx={{ fontFamily: FONT_DISPLAY, fontSize: 22, fontWeight: 800, color: COLORS.ink }}>
          {t("saved.title")}
        </Typography>
        <Typography sx={{ mt: 0.4, fontSize: 13, color: COLORS.inkMuted, lineHeight: 1.5 }}>
          {entries.length > 0 ? t("saved.count", { count: entries.length }) : t("saved.subtitle")}
        </Typography>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
        {waiting && Array.from({ length: 3 }, (_, index) => <OfferRowSkeleton key={index} alt={index % 2 === 1} />)}

        {!waiting && entries.length === 0 && <EmptySaved />}

        {!waiting &&
          entries.map((entry, index) =>
            entry.offer ? (
              <OfferRow
                key={entry.id}
                offer={entry.offer}
                alt={index % 2 === 1}
                onOpen={setOpen}
                note={<SinceSaved entry={entry} />}
              />
            ) : (
              <GoneRow key={entry.id} entry={entry} alt={index % 2 === 1} />
            )
          )}
      </Box>

      <OfferPanel offer={open} siblings={all} onClose={() => setOpen(null)} onPick={setOpen} surface={surface} />
    </>
  );
};
