"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Box, Stack, Typography } from "@mui/material";
import { keyframes } from "@mui/system";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import FlightTakeoffRoundedIcon from "@mui/icons-material/FlightTakeoffRounded";
import { COLORS, FONT_DISPLAY, RADIUS } from "@/shared/design/tokens";
import { eur, ltr } from "@/shared/format/formatters";
import { shortDeparture, type Offer } from "@/features/offers/lib/offerModel";
import { useOffersData } from "@/features/offers/hooks/useOffersData";
import { OfferRow, OfferRowSkeleton } from "@/features/offers/components/OfferRow";
import { OfferPanel, type OfferPanelSurface } from "@/features/offers/offer-detail/components/OfferPanel";
import { usePreloadOfferPanel } from "@/features/offers/offer-detail/hooks/usePreloadOfferPanel";
import { useLoadSavedOffers, useSavedOffers } from "@/features/offers/saved/hooks/useSavedOffers";
import {
  daysUntil,
  savedEntries,
  sortSaved,
  summariseSaved,
  type SavedEntry,
  type SavedSort,
  type SavedSummary,
} from "@/features/offers/saved/lib/savedOffers";
import { DAY_MS, SAVED_ACCENT_PX, SAVED_HEARTBEAT_MS, SAVED_SORTS } from "@/features/offers/saved/constants";

const heartbeat = keyframes`
  0%, 60%, 100% { transform: scale(1); }
  15% { transform: scale(1.18); }
  30% { transform: scale(0.96); }
  45% { transform: scale(1.1); }
`;

const useTodayMs = (): number | null => {
  const [today, setToday] = useState<number | null>(null);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setToday(Math.floor(Date.now() / DAY_MS) * DAY_MS);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  return today;
};

const accentOf = (entry: SavedEntry): string => {
  if (!entry.offer) return COLORS.borderStrong;
  if (entry.sinceSaved === null) return COLORS.saved;
  return entry.sinceSaved < 0 ? COLORS.positive : COLORS.negative;
};

const HeartBadge = ({ size, beat = false }: { size: number; beat?: boolean }) => (
  <Box
    aria-hidden
    sx={{
      flex: "none",
      width: size,
      height: size,
      borderRadius: "50%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      bgcolor: COLORS.saved,
      color: COLORS.surface,
      boxShadow: `0 6px 18px -6px ${COLORS.saved}`,
      "& svg": beat ? { animation: `${heartbeat} ${SAVED_HEARTBEAT_MS}ms ease-in-out infinite` } : {},
      "@media (prefers-reduced-motion: reduce)": { "& svg": { animation: "none" } },
    }}
  >
    <FavoriteRoundedIcon sx={{ fontSize: size * 0.5 }} />
  </Box>
);

const Stat = ({ value, label, color }: { value: number; label: string; color: string }) => (
  <Box
    sx={{
      flex: 1,
      minWidth: 0,
      px: 1.25,
      py: 1,
      borderRadius: `${RADIUS.md}px`,
      bgcolor: `color-mix(in srgb, ${COLORS.surface} 78%, transparent)`,
      textAlign: "center",
    }}
  >
    <Typography sx={{ fontFamily: FONT_DISPLAY, fontSize: 24, fontWeight: 800, lineHeight: 1.1, color, fontVariantNumeric: "tabular-nums" }}>
      {value}
    </Typography>
    <Typography noWrap sx={{ fontSize: 11.5, fontWeight: 600, color: COLORS.inkMuted }}>
      {label}
    </Typography>
  </Box>
);

const SavedHero = ({ summary }: { summary: SavedSummary }) => {
  const t = useTranslations("offers");
  const strong = (chunks: ReactNode) => (
    <Box component="span" sx={{ fontWeight: 800, color: summary.net < 0 ? COLORS.positive : COLORS.negative }}>
      {chunks}
    </Box>
  );
  const amount = ltr(eur(Math.abs(summary.net)));

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: `${RADIUS.lg}px`,
        background: `linear-gradient(135deg, ${COLORS.savedSoft} 0%, color-mix(in srgb, ${COLORS.savedSoft} 35%, ${COLORS.surface}) 100%)`,
        border: `1px solid color-mix(in srgb, ${COLORS.saved} 22%, transparent)`,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <HeartBadge size={48} beat />
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" sx={{ fontFamily: FONT_DISPLAY, fontSize: 22, fontWeight: 800, color: COLORS.ink, lineHeight: 1.15 }}>
            {t("saved.title")}
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: COLORS.inkMuted, lineHeight: 1.45 }}>
            {t("saved.count", { count: summary.watching })}
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mt: 1.75 }}>
        <Stat value={summary.watching} label={t("saved.statWatching")} color={COLORS.saved} />
        <Stat value={summary.cheaper} label={t("saved.statCheaper")} color={COLORS.positive} />
        <Stat value={summary.dearer} label={t("saved.statDearer")} color={COLORS.negative} />
      </Stack>

      <Typography sx={{ mt: 1.5, fontSize: 13.5, color: COLORS.ink, lineHeight: 1.5 }}>
        {summary.net === 0
          ? t("saved.netSame")
          : t.rich(summary.net < 0 ? "saved.netCheaper" : "saved.netDearer", { amount, b: strong })}
      </Typography>
    </Box>
  );
};

const SortChips = ({ sort, onChange }: { sort: SavedSort; onChange: (next: SavedSort) => void }) => {
  const t = useTranslations("offers");
  return (
    <Stack direction="row" spacing={0.75} role="radiogroup" aria-label={t("saved.sortLabel")} sx={{ overflowX: "auto", pb: 0.25 }}>
      {SAVED_SORTS.map((option) => {
        const selected = option === sort;
        return (
          <Box
            key={option}
            component="button"
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            sx={{
              flex: "none",
              minHeight: 36,
              px: 1.75,
              borderRadius: `${RADIUS.pill}px`,
              border: `1px solid ${selected ? COLORS.brand : COLORS.borderStrong}`,
              bgcolor: selected ? COLORS.brand : "transparent",
              color: selected ? COLORS.canvas : COLORS.ink,
              fontFamily: "inherit",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {t(`saved.sort.${option}`)}
          </Box>
        );
      })}
    </Stack>
  );
};

const SinceSaved = ({ entry }: { entry: SavedEntry }) => {
  const t = useTranslations("offers");
  const difference = entry.sinceSaved;
  const cheaper = difference !== null && difference < 0;
  const tone =
    difference === null
      ? { bg: COLORS.savedSoft, fg: COLORS.saved }
      : cheaper
        ? { bg: COLORS.positiveSoft, fg: COLORS.positive }
        : { bg: COLORS.negativeSoft, fg: COLORS.negative };

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 26,
        px: 1.25,
        borderRadius: `${RADIUS.pill}px`,
        bgcolor: tone.bg,
        color: tone.fg,
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {difference === null
        ? t("saved.sameSince")
        : cheaper
          ? t("saved.cheaperSince", { amount: eur(Math.abs(difference)) })
          : t("saved.dearerSince", { amount: eur(Math.abs(difference)) })}
    </Box>
  );
};

const DepartsIn = ({ departure, today }: { departure: string; today: number | null }) => {
  const t = useTranslations("offers");
  if (today === null) return null;
  const days = daysUntil(departure, today);
  if (days === null) return null;
  return (
    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flex: "none", color: COLORS.inkMuted }}>
      <FlightTakeoffRoundedIcon sx={{ fontSize: 15 }} />
      <Typography sx={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>
        {days < 0 ? t("saved.departed") : t("saved.departsIn", { days })}
      </Typography>
    </Stack>
  );
};

const cardSx = (entry: SavedEntry) => ({
  borderRadius: `${RADIUS.lg}px`,
  border: `1px solid ${COLORS.border}`,
  borderLeft: `${SAVED_ACCENT_PX}px solid ${accentOf(entry)}`,
  bgcolor: COLORS.surface,
  overflow: "hidden",
});

const GoneCard = ({ entry }: { entry: SavedEntry }) => {
  const t = useTranslations("offers");
  const { saved } = entry;
  const nights = saved.nights ? ` · ${t("units.nightsShort", { count: saved.nights })}` : "";
  return (
    <Stack component="li" direction="row" alignItems="center" spacing={1.5} sx={{ ...cardSx(entry), px: 2, py: 1.4 }}>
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

const SavedCard = ({ entry, today, onOpen }: { entry: SavedEntry; today: number | null; onOpen: (offer: Offer) => void }) => {
  if (!entry.offer) return <GoneCard entry={entry} />;
  return (
    <Box component="li" sx={cardSx(entry)}>
      <OfferRow offer={entry.offer} alt={false} onOpen={onOpen} />
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1, flexWrap: "wrap", columnGap: 1, rowGap: 0.75 }}>
        <SinceSaved entry={entry} />
        <DepartsIn departure={entry.offer.departure} today={today} />
      </Stack>
    </Box>
  );
};

const EmptySaved = () => {
  const t = useTranslations("offers");
  const steps = [t("saved.how1"), t("saved.how2"), t("saved.how3")];
  return (
    <Stack alignItems="center" justifyContent="center" sx={{ minHeight: "100%", py: 3, textAlign: "center" }}>
      <Box
        aria-hidden
        sx={{
          p: 2,
          borderRadius: "50%",
          background: `radial-gradient(circle, color-mix(in srgb, ${COLORS.saved} 22%, transparent) 0%, transparent 70%)`,
        }}
      >
        <HeartBadge size={68} beat />
      </Box>
      <Typography sx={{ mt: 1, fontFamily: FONT_DISPLAY, fontSize: 21, fontWeight: 800, color: COLORS.ink }}>{t("saved.empty")}</Typography>

      <Box
        component="ol"
        sx={{
          listStyle: "none",
          m: 0,
          mt: 2.5,
          p: 0,
          width: "100%",
          maxWidth: 360,
          textAlign: "start",
          borderRadius: `${RADIUS.lg}px`,
          border: `1px solid ${COLORS.border}`,
          bgcolor: COLORS.surface,
          overflow: "hidden",
        }}
      >
        {steps.map((step, index) => (
          <Stack
            key={step}
            component="li"
            direction="row"
            alignItems="center"
            spacing={1.5}
            sx={{ px: 2, py: 1.5, borderTop: index === 0 ? "none" : `1px solid ${COLORS.border}` }}
          >
            <Box
              aria-hidden
              sx={{
                flex: "none",
                width: 28,
                height: 28,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                bgcolor: COLORS.savedSoft,
                color: COLORS.saved,
                fontSize: 13,
                fontWeight: 800,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {index + 1}
            </Box>
            <Typography sx={{ fontSize: 14, color: COLORS.ink, lineHeight: 1.45 }}>{step}</Typography>
          </Stack>
        ))}
      </Box>

      <Box
        component={Link}
        href="/"
        sx={{
          mt: 2.5,
          width: "100%",
          maxWidth: 360,
          minHeight: 48,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: `${RADIUS.pill}px`,
          bgcolor: COLORS.brand,
          color: COLORS.canvas,
          fontSize: 14.5,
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
  const { all, isLoading } = useOffersData();
  useLoadSavedOffers();
  const loaded = useSavedOffers((state) => state.loaded);
  const saved = useSavedOffers((state) => state.saved);
  const [open, setOpen] = useState<Offer | null>(null);
  const [sort, setSort] = useState<SavedSort>("newest");
  const today = useTodayMs();
  usePreloadOfferPanel();

  const entries = useMemo(() => savedEntries(saved, all), [saved, all]);
  const summary = useMemo(() => summariseSaved(entries), [entries]);
  const shown = useMemo(() => sortSaved(entries, sort), [entries, sort]);
  const waiting = !loaded || (isLoading && entries.length > 0);

  return (
    <>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", px: 2, py: 2 }}>
        {waiting && Array.from({ length: 3 }, (_, index) => <OfferRowSkeleton key={index} alt={index % 2 === 1} />)}

        {!waiting && entries.length === 0 && <EmptySaved />}

        {!waiting && entries.length > 0 && (
          <Stack spacing={1.75}>
            <SavedHero summary={summary} />
            {entries.length > 1 && <SortChips sort={sort} onChange={setSort} />}
            <Stack component="ul" spacing={1.25} sx={{ listStyle: "none", m: 0, p: 0 }}>
              {shown.map((entry) => (
                <SavedCard key={entry.id} entry={entry} today={today} onOpen={setOpen} />
              ))}
            </Stack>
          </Stack>
        )}
      </Box>

      <OfferPanel offer={open} siblings={all} onClose={() => setOpen(null)} onPick={setOpen} surface={surface} />
    </>
  );
};
