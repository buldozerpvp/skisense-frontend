"use client";

import { useMemo, useState } from "react";
import { Box, Drawer, Stack, Typography } from "@mui/material";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { useLocale, useTranslations } from "next-intl";
import { COLORS, FONT_DISPLAY, RADIUS } from "@/shared/design/tokens";
import { countryName, eur } from "@/shared/format/formatters";
import { BRANDS } from "@/features/brands/constants";
import { useOfferLabels } from "@/features/offers/hooks/useOfferLabels";
import { SORT_ORDER } from "@/features/offers/constants";
import { countBy, filterOffers, type OfferFilters, type Offer } from "@/features/offers/lib/offerModel";
import { useOfferFilters } from "@/features/offers/hooks/useOfferFilters";
import { type FlightStatus } from "@/features/offers/inclusions/lib/packageInclusions";
import { BOARD_ORDER, type BoardBasis } from "@/features/offers/inclusions/lib/board";
import { OfferIcon } from "@/features/offers/components/OfferIcon";
import { CountryFlag } from "@/shared/flags/components/CountryFlag";
import { ValuePicker } from "@/features/offers/filtering/components/ValuePicker";
import { FilterPresets } from "@/features/offers/filtering/components/FilterPresets";
import { useSwipeToClose } from "@/features/offers/filtering/hooks/useSwipeToClose";
import { FILTERABLE_PARTY_SIZES, FILTERABLE_PROPERTY_TYPES } from "@/features/offers/filtering/constants";

export const FilterSheet = ({
  open,
  onClose,
  offers,
  filters,
}: {
  open: boolean;
  onClose: () => void;
  offers: Offer[];
  filters: OfferFilters;
}) => {
  const t = useTranslations("filters");
  const isRtl = useLocale() === "he";
  const labels = useOfferLabels();
  const set = useOfferFilters((state) => state.set);
  const reset = useOfferFilters((state) => state.reset);
  const [picker, setPicker] = useState<"resort" | "hotel" | null>(null);
  const { paperRef, dragProps } = useSwipeToClose(onClose);

  const resortOptions = useMemo(
    () => countBy(offers, (offer) => offer.resortKey, (offer) => offer.resort),
    [offers]
  );

  const hotelScope = useMemo(
    () => (filters.resorts ? offers.filter((offer) => filters.resorts?.includes(offer.resortKey)) : offers),
    [offers, filters.resorts]
  );
  const hotelOptions = useMemo(
    () =>
      countBy(
        hotelScope,
        (offer) => offer.hotelKey || undefined,
        (offer) => offer.hotel ?? t("unnamed")
      ),
    [hotelScope, t]
  );
  const countryOptions = useMemo(
    () => countBy(offers, (offer) => offer.countryCode, (offer) => (offer.iso2 ? countryName(offer.iso2) : offer.countryName)),
    [offers]
  );
  const isoByCountry = useMemo(() => {
    const byCode = new Map<string, string>();
    for (const offer of offers) if (offer.iso2) byCode.set(offer.countryCode, offer.iso2);
    return byCode;
  }, [offers]);
  const nightOptions = useMemo(() => {
    const seen = new Set<number>();
    for (const offer of offers) if (offer.nights) seen.add(offer.nights);
    return [...seen].sort((a, b) => a - b);
  }, [offers]);
  const partyOptions = useMemo(() => {
    const seen = new Set<number>();
    for (const offer of offers) seen.add(offer.pax);
    return FILTERABLE_PARTY_SIZES.filter((size) => seen.has(size));
  }, [offers]);
  const priceCeiling = useMemo(
    () => offers.reduce((max, offer) => Math.max(max, offer.total), 0),
    [offers]
  );

  const resultCount = useMemo(() => filterOffers(offers, filters).length, [offers, filters]);

  const toggleIn = (
    field: "countries" | "brands",
    value: string,
    every: string[]
  ) => {
    const current = filters[field];
    if (current === null) {
      set({ [field]: [value] });
      return;
    }
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    set({ [field]: next.length === 0 || next.length === every.length ? null : next });
  };

  const brandValues = BRANDS.map((brand) => brand.slug);
  const countryValues = countryOptions.map((option) => option.value);

  return (
    <>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={onClose}
        slotProps={{
          paper: {
            ref: paperRef,
            sx: {
              height: "92dvh",
              bgcolor: COLORS.surface,
              backgroundImage: "none",
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              borderTop: `1px solid ${COLORS.borderStrong}`,
            },
          },
        }}
      >
        <Stack sx={{ height: "100%" }}>
          <Box
            {...dragProps}
            sx={{ flex: "0 0 auto", touchAction: "none", cursor: "grab", "&:active": { cursor: "grabbing" } }}
          >
            <Box sx={{ pt: 1.2, pb: 0.3, display: "flex", justifyContent: "center" }} aria-hidden>
              <Box sx={{ width: 40, height: 4, borderRadius: 999, bgcolor: COLORS.borderStrong }} />
            </Box>

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ px: 2.25, pt: 0.75, pb: 1.25, borderBottom: `1px solid ${COLORS.border}` }}
            >
              <Typography sx={{ fontFamily: FONT_DISPLAY, fontSize: 18, fontWeight: 800, color: COLORS.ink }}>
                {t("filters")}
              </Typography>
              <Box
                component="button"
                type="button"
                onClick={reset}
                sx={{ minHeight: 40, border: "none", bgcolor: "transparent", color: COLORS.brand, fontSize: 13.5, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}
              >
                {t("resetAll")}
              </Box>
            </Stack>
          </Box>

          <Box sx={{ flex: 1, overflowY: "auto", px: 2.25, WebkitOverflowScrolling: "touch" }}>
            <FilterPresets filters={filters} />
            <DrillRow
              label={t("resort")}
              sub={
                filters.resorts
                  ? resortOptions
                      .filter((option) => filters.resorts?.includes(option.value))
                      .map((option) => option.label)
                      .join(", ") || t("noneLower")
                  : t("resortsCount", { count: resortOptions.length })
              }
              value={filters.resorts ? t("nSelected", { count: filters.resorts.length }) : t("any")}
              onClick={() => setPicker("resort")}
              isRtl={isRtl}
            />
            <DrillRow
              label={t("hotel")}
              sub={filters.resorts ? t("hotelsInResorts", { count: hotelOptions.length }) : t("hotelsCount", { count: hotelOptions.length })}
              value={filters.hotels ? t("nSelected", { count: filters.hotels.length }) : t("any")}
              onClick={() => setPicker("hotel")}
              isRtl={isRtl}
            />

            <Section label={t("package")}>
              <ChipGroup>
                {(["included", "land-only", "unknown"] as FlightStatus[]).map((state) => (
                  <Chip
                    key={state}
                    label={labels.flight(state)}
                    on={filters.flights?.includes(state) ?? false}
                    onClick={() => {
                      const base = filters.flights ?? [];
                      const next = base.includes(state) ? base.filter((f) => f !== state) : [...base, state];
                      set({ flights: next.length === 0 || next.length === 3 ? null : next });
                    }}
                  />
                ))}
                <Chip label={t("showAll")} on={filters.flights === null} onClick={() => set({ flights: null })} />
              </ChipGroup>
              <Typography sx={{ mt: 1, fontSize: 10.5, color: COLORS.inkFaint, lineHeight: 1.5 }}>
                {t("packageNote")}
              </Typography>
            </Section>

            <Section label={t("meals")}>
              <ChipGroup>
                {BOARD_ORDER.map((board) => (
                  <Chip
                    key={board}
                    label={labels.board(board)}
                    icon={board === "unknown" ? undefined : <OfferIcon name={board} size={15} />}
                    on={filters.board?.includes(board) ?? false}
                    onClick={() => {
                      const base = filters.board ?? [];
                      const next = base.includes(board) ? base.filter((b) => b !== board) : [...base, board];
                      set({ board: next.length === 0 || next.length === BOARD_ORDER.length ? null : (next as BoardBasis[]) });
                    }}
                  />
                ))}
                <Chip label={t("any")} on={filters.board === null} onClick={() => set({ board: null })} />
              </ChipGroup>
            </Section>

            <Section label={t("country")}>
              <ChipGroup>
                <Chip label={t("all")} on={filters.countries === null} onClick={() => set({ countries: null })} />
                {countryOptions.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    icon={<CountryFlag iso2={isoByCountry.get(option.value)} />}
                    on={filters.countries?.includes(option.value) ?? false}
                    onClick={() => toggleIn("countries", option.value, countryValues)}
                  />
                ))}
              </ChipGroup>
            </Section>

            <Section label={t("operator")}>
              <ChipGroup>
                <Chip label={t("allN", { count: BRANDS.length })} on={filters.brands === null} onClick={() => set({ brands: null })} />
                {BRANDS.map((brand) => (
                  <Chip
                    key={brand.slug}
                    label={brand.name}
                    on={filters.brands?.includes(brand.slug) ?? false}
                    onClick={() => toggleIn("brands", brand.slug, brandValues)}
                  />
                ))}
              </ChipGroup>
            </Section>

            <Section label={t("type")}>
              <ChipGroup>
                {FILTERABLE_PROPERTY_TYPES.map((type) => (
                  <Chip
                    key={type}
                    label={labels.propertyType(type)}
                    icon={<OfferIcon name={type} size={15} />}
                    on={filters.types.includes(type)}
                    onClick={() =>
                      set({
                        types: filters.types.includes(type)
                          ? filters.types.filter((t) => t !== type)
                          : [...filters.types, type],
                      })
                    }
                  />
                ))}
              </ChipGroup>
            </Section>

            <Section label={t("people")}>
              <ChipGroup>
                {partyOptions.map((size) => (
                  <Chip
                    key={size}
                    label={String(size)}
                    on={filters.party === size}
                    onClick={() => set({ party: filters.party === size ? "any" : size })}
                  />
                ))}
                <Chip label={t("any")} on={filters.party === "any"} onClick={() => set({ party: "any" })} />
              </ChipGroup>
            </Section>

            <Section label={t("nights")}>
              <ChipGroup>
                {nightOptions.map((nights) => (
                  <Chip
                    key={nights}
                    label={t("nightsShort", { count: nights })}
                    on={filters.nights?.includes(nights) ?? false}
                    onClick={() => {
                      const base = filters.nights ?? [];
                      const next = base.includes(nights) ? base.filter((n) => n !== nights) : [...base, nights];
                      set({ nights: next.length === 0 ? null : next });
                    }}
                  />
                ))}
                <Chip label={t("any")} on={filters.nights === null} onClick={() => set({ nights: null })} />
              </ChipGroup>
            </Section>

            <Section label={t("departure")}>
              <Stack direction="row" spacing={1} alignItems="center">
                <DateField value={filters.from} onChange={(from) => set({ from })} label={t("fromDate")} />
                <Typography aria-hidden sx={{ color: COLORS.inkMuted, fontSize: 13 }}>{isRtl ? "←" : "→"}</Typography>
                <DateField value={filters.to} onChange={(to) => set({ to })} label={t("toDate")} />
              </Stack>
            </Section>

            <Section
              label={t("totalPrice")}
              aside={filters.maxTotal === null ? t("anyLower") : t("upTo", { price: eur(filters.maxTotal) })}
            >
              <PriceSlider
                offers={offers}
                ceiling={priceCeiling}
                value={filters.maxTotal}
                onChange={(maxTotal) => set({ maxTotal })}
              />
            </Section>

            <Section
              label={t("pricePerPerson")}
              aside={filters.maxPerPerson === null ? t("anyLower") : t("upTo", { price: eur(filters.maxPerPerson) })}
            >
              <ChipGroup>
                {[600, 900, 1500, 2500].map((cap) => (
                  <Chip
                    key={cap}
                    label={t("atMost", { price: eur(cap) })}
                    on={filters.maxPerPerson === cap}
                    onClick={() => set({ maxPerPerson: filters.maxPerPerson === cap ? null : cap })}
                  />
                ))}
                <Chip label={t("any")} on={filters.maxPerPerson === null} onClick={() => set({ maxPerPerson: null })} />
              </ChipGroup>
            </Section>

            <Section label={t("overnightChange")}>
              <ChipGroup>
                <Chip label={t("any")} on={filters.change === "any"} onClick={() => set({ change: "any" })} />
                <Chip label={t("dropped")} on={filters.change === "down"} onClick={() => set({ change: "down" })} />
                <Chip label={t("rose")} on={filters.change === "up"} onClick={() => set({ change: "up" })} />
              </ChipGroup>
            </Section>

            <Section label={t("status")}>
              <ChipGroup>
                <Chip label={t("any")} on={filters.status === "any"} onClick={() => set({ status: "any" })} />
                <Chip label={t("newToday")} on={filters.status === "new"} onClick={() => set({ status: "new" })} />
              </ChipGroup>
            </Section>

            <Section label={t("sortBy")}>
              <ChipGroup>
                {SORT_ORDER.map((sort) => (
                  <Chip key={sort} label={labels.sort(sort)} on={filters.sort === sort} onClick={() => set({ sort })} />
                ))}
              </ChipGroup>
            </Section>

            <Box sx={{ height: 12 }} />
          </Box>

          <Stack
            direction="row"
            spacing={1.25}
            sx={{ px: 2.25, pt: 1.4, pb: "calc(18px + env(safe-area-inset-bottom))", borderTop: `1px solid ${COLORS.border}` }}
          >
            <Box
              component="button"
              type="button"
              onClick={onClose}
              sx={{ flexShrink: 0, minHeight: 48, px: 2.2, borderRadius: `${RADIUS.pill}px`, border: `1px solid ${COLORS.borderStrong}`, bgcolor: "transparent", color: COLORS.ink, fontSize: 13.5, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}
            >
              {t("close")}
            </Box>
            <Box
              component="button"
              type="button"
              onClick={onClose}
              sx={{ flex: 1, minHeight: 48, borderRadius: `${RADIUS.pill}px`, border: "none", bgcolor: COLORS.brand, color: COLORS.canvas, fontSize: 14, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" }}
            >
              {t("showOffers", { count: resultCount })}
            </Box>
          </Stack>
        </Stack>
      </Drawer>

      <ValuePicker
        open={picker === "resort"}
        title={t("resort")}
        subtitle={filters.resorts ? t("selectedOf", { selected: filters.resorts.length, total: resortOptions.length }) : t("resortsCount", { count: resortOptions.length })}
        options={resortOptions}
        selected={filters.resorts}
        onChange={(resorts) => set({ resorts, hotels: null })}
        onClose={() => setPicker(null)}
        resultCount={resultCount}
      />
      <ValuePicker
        open={picker === "hotel"}
        title={t("hotel")}
        subtitle={filters.resorts ? t("inSelectedResorts") : t("hotelsCount", { count: hotelOptions.length })}
        options={hotelOptions}
        selected={filters.hotels}
        onChange={(hotels) => set({ hotels })}
        onClose={() => setPicker(null)}
        resultCount={resultCount}
      />
    </>
  );
};

const DrillRow = ({ label, sub, value, onClick, isRtl }: { label: string; sub: string; value: string; onClick: () => void; isRtl: boolean }) => {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: "100%",
        minHeight: 58,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        py: 1.2,
        textAlign: "left",
        border: "none",
        borderBottom: `1px solid ${COLORS.border}`,
        bgcolor: "transparent",
        fontFamily: "inherit",
        cursor: "pointer",
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: COLORS.inkMuted }}>
          {label}
        </Typography>
        <Typography noWrap sx={{ fontSize: 11, color: COLORS.inkFaint }}>{sub}</Typography>
      </Box>
      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: COLORS.ink }}>{value}</Typography>
        <ChevronRightRoundedIcon sx={isRtl ? { fontSize: 18, color: COLORS.inkFaint, transform: "scaleX(-1)" } : { fontSize: 18, color: COLORS.inkFaint }} />
      </Stack>
    </Box>
  );
};

const Section = ({ label, aside, children }: { label: string; aside?: string; children: React.ReactNode }) => {
  return (
    <Box sx={{ py: 1.6, borderBottom: `1px solid ${COLORS.border}` }}>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.1 }}>
        <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: COLORS.inkMuted }}>
          {label}
        </Typography>
        {aside && (
          <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: COLORS.ink, fontVariantNumeric: "tabular-nums" }}>
            {aside}
          </Typography>
        )}
      </Stack>
      {children}
    </Box>
  );
};

const ChipGroup = ({ children }: { children: React.ReactNode }) => {
  return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.9 }}>{children}</Box>;
};

const Chip = ({ label, icon, on, onClick }: { label: string; icon?: React.ReactNode; on: boolean; onClick: () => void }) => {
  return (
    <Box
      component="button"
      type="button"
      aria-pressed={on}
      onClick={onClick}
      sx={{
        minHeight: 40,
        px: 1.6,
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        borderRadius: `${RADIUS.pill}px`,
        border: `1px solid ${on ? COLORS.brand : COLORS.borderStrong}`,
        bgcolor: on ? COLORS.brand : "transparent",
        color: on ? COLORS.canvas : COLORS.ink,
        fontSize: 12.5,
        fontWeight: on ? 700 : 600,
        fontFamily: "inherit",
        cursor: "pointer",
        transition: "background-color 120ms ease, color 120ms ease",
      }}
    >
      {on && <CheckRoundedIcon aria-hidden sx={{ fontSize: 16, mx: -0.25 }} />}
      {icon}
      {label}
    </Box>
  );
};

const DateField = ({ value, onChange, label }: { value: string | null; onChange: (next: string | null) => void; label: string }) => {
  return (
    <Box
      component="input"
      type="date"
      aria-label={label}
      value={value ?? ""}
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value || null)}
      sx={{
        flex: 1,
        minWidth: 0,
        minHeight: 44,
        px: 1.5,
        borderRadius: `${RADIUS.lg}px`,
        border: `1px solid ${COLORS.borderStrong}`,
        bgcolor: "transparent",
        color: value ? COLORS.ink : COLORS.inkMuted,
        fontSize: 16,
        fontFamily: "inherit",
      }}
    />
  );
};

const PriceSlider = ({
  offers,
  ceiling,
  value,
  onChange,
}: {
  offers: Offer[];
  ceiling: number;
  value: number | null;
  onChange: (next: number | null) => void;
}) => {
  const buckets = useMemo(() => {
    const count = 12;
    const size = Math.max(Math.ceil(ceiling / count), 1);
    const bins = new Array(count).fill(0) as number[];
    for (const offer of offers) {
      const index = Math.min(Math.floor(offer.total / size), count - 1);
      bins[index] += 1;
    }
    const peak = Math.max(...bins, 1);
    return bins.map((n, index) => ({ height: (n / peak) * 100, from: index * size }));
  }, [offers, ceiling]);

  const t = useTranslations("filters");
  const cap = value ?? ceiling;

  return (
    <Box>
      <Stack direction="row" spacing="3px" alignItems="flex-end" sx={{ height: 34 }} aria-hidden>
        {buckets.map((bucket) => (
          <Box
            key={bucket.from}
            sx={{
              flex: 1,
              height: `${Math.max(bucket.height, 4)}%`,
              borderRadius: "2px",
              bgcolor: bucket.from <= cap ? COLORS.brand : COLORS.border,
            }}
          />
        ))}
      </Stack>
      <Box
        component="input"
        type="range"
        aria-label={t("maxTotalAria")}
        min={0}
        max={ceiling || 1}
        step={50}
        value={cap}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          const next = Number(event.target.value);
          onChange(next >= ceiling ? null : next);
        }}
        sx={{ width: "100%", mt: 1, accentColor: COLORS.brand, height: 36 }}
      />
    </Box>
  );
};
