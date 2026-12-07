"use client";

import { Box, Stack } from "@mui/material";
import { useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import TableRowsRoundedIcon from "@mui/icons-material/TableRowsRounded";
import { Alert, AlertTitle } from "@mui/material";
import { useLatestOffers } from "@/features/prices/hooks/usePrices";
import { OffersTable } from "@/features/offers/components/OffersTable";
import { SectionHeading } from "@/features/app-shell/components/SectionHeading";
import { useOffersBrowsing } from "@/features/offers/hooks/useOffersBrowsing";
import { getBrand } from "@/features/brands/constants";
import { BrandAnalytics } from "@/features/analytics/components/BrandAnalytics";
import { BrandHero, type BrandStat } from "@/features/brands/components/BrandHero";
import { count, eur, shortDate } from "@/shared/format/formatters";
import { toIsoDay } from "@/features/analytics/lib/deriveSeries";
import type { AppMessages } from "@/i18n/englishMessages";

type TaglineSlug = keyof AppMessages["brands"]["taglines"];

export const BrandOffers = ({ slug }: { slug: string }) => {
  const t = useTranslations("brands");
  const brand = getBrand(slug);
  const taglineKey = `taglines.${slug as TaglineSlug}` as const;
  const tagline = t.has(taglineKey) ? t(taglineKey) : undefined;
  const { data, isLoading } = useLatestOffers();
  const source = useMemo(() => data?.find((s) => s.source === slug), [data, slug]);
  const setSelectedBrands = useOffersBrowsing((s) => s.setSelectedBrands);

  const stats = useMemo<BrandStat[]>(() => {
    const rows = source?.data ?? [];
    const avgPrice = rows.length > 0 ? rows.reduce((sum, r) => sum + r.priceEur, 0) / rows.length : 0;
    const nights = [...new Set(rows.map((r) => r.nights).filter((n): n is number => Boolean(n)))].sort(
      (a, b) => a - b
    );

    const properties = new Set(rows.map((r) => r.resort)).size;
    const list: BrandStat[] = [
      { value: count(rows.length), label: t("stats.pricedDates", { count: rows.length }) },
      { value: count(properties), label: t("stats.properties", { count: properties }) },
      { value: eur(Math.round(avgPrice)), label: t("stats.average") },
    ];
    if (nights.length > 0) list.push({ value: nights.join(" / "), label: t("stats.nights") });
    if (source?.day) list.push({ value: shortDate(toIsoDay(source.day)), label: t("stats.lastUpdated") });
    return list;
  }, [source, t]);

  useEffect(() => {
    setSelectedBrands([slug]);
    return () => setSelectedBrands([]);
  }, [setSelectedBrands, slug]);

  const hasRows = (source?.data.length ?? 0) > 0;

  if (!isLoading && !hasRows) {
    return (
      <Stack spacing={4}>
        <BrandHero brand={brand} slug={slug} tagline={tagline} stats={stats} />
        <Alert severity="info" variant="outlined">
          <AlertTitle>{t("noPricesTitle")}</AlertTitle>
          {t("noPricesBody", { name: brand?.name ?? slug })}
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack spacing={4}>
      <BrandHero brand={brand} slug={slug} tagline={tagline} stats={stats} />

      <Box component="section">
        <SectionHeading
          icon={<TableRowsRoundedIcon fontSize="small" />}
          title={t("offersTitle", { name: brand?.name ?? slug })}
          subtitle={t("offersSubtitle")}
        />
        <OffersTable />
      </Box>

      <BrandAnalytics slug={slug} />
    </Stack>
  );
};
