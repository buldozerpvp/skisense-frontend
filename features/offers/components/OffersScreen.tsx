"use client";

import { useMemo, useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import { COLORS, RADIUS } from "@/shared/design/tokens";
import { propertyTypeLabel } from "@/features/offers/lib/hotelLabels";
import { activeFilterCount, filterOffers, shortDeparture, sortLabel, type OfferFilters, type Offer } from "@/features/offers/lib/offerModel";
import { DEFAULT_FILTERS } from "@/features/offers/constants";
import { useOfferFilterValues, useOfferFilters } from "@/features/offers/hooks/useOfferFilters";
import { useOffersData } from "@/features/offers/hooks/useOffersData";
import { flightLabel } from "@/features/offers/inclusions/lib/packageInclusions";
import { boardLabel } from "@/features/offers/inclusions/lib/board";
import { count, eur } from "@/shared/format/formatters";
import { ChipRow, CountBar, FilterChip, SearchBar } from "@/features/offers/filtering/components/OffersSearchBar";
import { FilterSheet } from "@/features/offers/filtering/components/FilterSheet";
import { OfferRow, OfferRowSkeleton } from "@/features/offers/components/OfferRow";
import { OfferPanel } from "@/features/offers/offer-detail/components/OfferPanel";
import { usePreloadOfferPanel } from "@/features/offers/offer-detail/hooks/usePreloadOfferPanel";
import { useOfferShortcuts } from "@/features/offers/hooks/useOfferShortcuts";

const PAGE = 60;

export const OffersScreen = () => {
  const t = useTranslations("offers");
  const { all, visible, isLoading, isError } = useOffersData();
  const filters = useOfferFilterValues();
  const set = useOfferFilters((state) => state.set);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<Offer | null>(null);
  usePreloadOfferPanel();
  useOfferShortcuts(filters.query, all, setOpen);

  const activeCount = activeFilterCount(filters);

  const queryOnly = useMemo(
    () => (filters.query ? filterOffers(all, { ...DEFAULT_FILTERS, types: [], query: filters.query }) : []),
    [all, filters.query]
  );
  const hiddenByFilters = filters.query ? queryOnly.length - visible.length : 0;

  const rows = visible.slice(0, limit);

  return (
    <>
      <SearchBar
        value={filters.query}
        onChange={(query) => set({ query })}
        onOpenFilters={() => setSheetOpen(true)}
        activeCount={activeCount}
        placeholder={t("screen.searchPlaceholder")}
      />

      <ActiveChips filters={filters} />

      <CountBar
        left={t("screen.sortedFirst", { sort: sortLabel(t, filters.sort) })}
        right={
          activeCount > 0 || filters.query
            ? t("screen.countOf", { visible: count(visible.length), total: count(all.length) })
            : t("screen.offerCount", { count: all.length })
        }
      />

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
        {isLoading && Array.from({ length: 8 }, (_, index) => <OfferRowSkeleton key={index} alt={index % 2 === 1} />)}

        {isError && (
          <Note>{t("screen.loadError")}</Note>
        )}

        {!isLoading &&
          rows.map((offer, index) => (
            <OfferRow key={offer.key} offer={offer} alt={index % 2 === 1} onOpen={setOpen} />
          ))}

        {!isLoading && visible.length === 0 && (
          <Note>{filters.query ? t("screen.noMatchQuery", { query: filters.query }) : t("screen.noMatch")}</Note>
        )}

        {hiddenByFilters > 0 && (
          <Box sx={{ m: 2, p: 1.75, bgcolor: COLORS.surface, border: `1px solid ${COLORS.borderStrong}`, borderRadius: `${RADIUS.lg}px` }}>
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: COLORS.ink }}>
              {t("screen.hiddenMatches", { count: hiddenByFilters, query: filters.query })}
            </Typography>
            <Typography sx={{ mt: 0.75, fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.55 }}>
              {t("screen.hiddenExplain")}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1.4 }}>
              <Box
                component="button"
                type="button"
                onClick={() => useOfferFilters.getState().reset()}
                sx={{ flex: 1, minHeight: 42, borderRadius: `${RADIUS.md}px`, border: "none", bgcolor: COLORS.brand, color: COLORS.canvas, fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" }}
              >
                {t("screen.searchAll", { count: count(all.length) })}
              </Box>
              <Box
                component="button"
                type="button"
                onClick={() => setSheetOpen(true)}
                sx={{ flexShrink: 0, minHeight: 42, px: 1.9, borderRadius: `${RADIUS.md}px`, border: `1px solid ${COLORS.borderStrong}`, bgcolor: "transparent", color: COLORS.ink, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}
              >
                {t("screen.editFilters")}
              </Box>
            </Stack>
          </Box>
        )}

        {visible.length > rows.length && (
          <Box sx={{ p: 2 }}>
            <Box
              component="button"
              type="button"
              onClick={() => setLimit((current) => current + PAGE)}
              sx={{ width: "100%", minHeight: 44, borderRadius: `${RADIUS.md}px`, border: `1px solid ${COLORS.borderStrong}`, bgcolor: "transparent", color: COLORS.ink, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}
            >
              {t("screen.showMore", { count: count(Math.min(PAGE, visible.length - rows.length)) })}
            </Box>
          </Box>
        )}
      </Box>

      <FilterSheet open={sheetOpen} onClose={() => setSheetOpen(false)} offers={all} filters={filters} />
      <OfferPanel offer={open} siblings={all} onClose={() => setOpen(null)} onPick={setOpen} />
    </>
  );
};

export const ActiveChips = ({ filters }: { filters: OfferFilters }) => {
  const set = useOfferFilters((state) => state.set);
  const t = useTranslations("offers");
  const chips: { label: string; clear: () => void }[] = [];

  if (filters.flights) {
    chips.push({
      label: filters.flights.map((state) => flightLabel(t, state)).join(", "),
      clear: () => set({ flights: null }),
    });
  }

  if (filters.resorts) chips.push({ label: t("chips.resorts", { count: filters.resorts.length }), clear: () => set({ resorts: null }) });
  if (filters.hotels) chips.push({ label: t("chips.hotels", { count: filters.hotels.length }), clear: () => set({ hotels: null }) });
  if (filters.countries) chips.push({ label: t("chips.countries", { count: filters.countries.length }), clear: () => set({ countries: null }) });
  if (filters.brands) chips.push({ label: t("chips.operators", { count: filters.brands.length }), clear: () => set({ brands: null }) });
  if (filters.types.length !== 2 || !filters.types.includes("hotel") || !filters.types.includes("club")) {
    chips.push({
      label: filters.types.length ? filters.types.map((type) => propertyTypeLabel(t, type)).join(", ") : t("chips.noType"),
      clear: () => set({ types: DEFAULT_FILTERS.types }),
    });
  }
  if (filters.board) {
    chips.push({ label: filters.board.map((b) => boardLabel(t, b)).join(", "), clear: () => set({ board: null }) });
  }
  if (filters.party !== "any") chips.push({ label: t("units.people", { count: filters.party }), clear: () => set({ party: "any" }) });
  if (filters.nights) chips.push({ label: filters.nights.map((n) => t("units.nightsShort", { count: n })).join(", "), clear: () => set({ nights: null }) });
  if (filters.from) chips.push({ label: t("chips.from", { date: shortDeparture(filters.from) }), clear: () => set({ from: null }) });
  if (filters.to) chips.push({ label: t("chips.to", { date: shortDeparture(filters.to) }), clear: () => set({ to: null }) });
  if (filters.maxTotal !== null)
    chips.push({ label: t("chips.upTo", { price: eur(filters.maxTotal) }), clear: () => set({ maxTotal: null }) });
  if (filters.maxPerPerson !== null)
    chips.push({ label: t("chips.eachUpTo", { price: eur(filters.maxPerPerson) }), clear: () => set({ maxPerPerson: null }) });
  if (filters.change !== "any")
    chips.push({ label: filters.change === "down" ? t("chips.dropped") : t("chips.rose"), clear: () => set({ change: "any" }) });
  if (filters.status !== "any") chips.push({ label: t("chips.newToday"), clear: () => set({ status: "any" }) });

  if (chips.length === 0) return null;

  return (
    <ChipRow>
      {chips.map((chip) => (
        <FilterChip key={chip.label} label={chip.label} onClear={chip.clear} />
      ))}
    </ChipRow>
  );
};

const Note = ({ children }: { children: React.ReactNode }) => {
  return (
    <Typography sx={{ p: 3, fontSize: 13, color: COLORS.inkMuted, textAlign: "center", lineHeight: 1.6 }}>
      {children}
    </Typography>
  );
};
