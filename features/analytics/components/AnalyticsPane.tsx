"use client";

import { useMemo } from "react";
import { Stack } from "@mui/material";
import { useAllOffers, useLatestOffers } from "@/features/prices/hooks/usePrices";
import { useOffersBrowsing } from "@/features/offers/hooks/useOffersBrowsing";
import { buildOffers } from "@/features/offers/lib/offerModel";
import { buildHomeModel, operatorSeasons } from "@/features/analytics/lib/homeModel";
import { buildMarketPulse } from "@/features/analytics/lib/marketPulse";
import { buildSeasonCalendar } from "@/features/analytics/lib/seasonCalendar";
import { budgetOffers } from "@/features/analytics/lib/budgetFinder";
import { MarketPulse } from "@/features/analytics/charts/components/MarketPulse";
import { SeasonCalendar } from "@/features/analytics/charts/components/SeasonCalendar";
import { BudgetFinder } from "@/features/analytics/charts/components/BudgetFinder";
import { OperatorSeasonLines } from "@/features/analytics/charts/components/OperatorSeasonLines";

export const AnalyticsPane = () => {
  const { data: latest, isFetching: latestFetching } = useLatestOffers();
  const { data: history, isFetching: historyFetching } = useAllOffers();
  const selectedBrands = useOffersBrowsing((s) => s.selectedBrands);

  const scopedHistory = useMemo(() => {
    if (!history || selectedBrands.length === 0) return history;
    return history.filter((source) => selectedBrands.includes(source.source));
  }, [history, selectedBrands]);

  const offers = useMemo(() => {
    const all = buildOffers(latest, history);
    if (selectedBrands.length === 0) return all;
    return all.filter((offer) => selectedBrands.includes(offer.source));
  }, [latest, history, selectedBrands]);

  const pulse = useMemo(() => buildMarketPulse(scopedHistory), [scopedHistory]);
  const calendar = useMemo(() => buildSeasonCalendar(offers), [offers]);
  const packages = useMemo(() => budgetOffers(offers), [offers]);
  const seasons = useMemo(() => operatorSeasons(buildHomeModel(scopedHistory).offers), [scopedHistory]);

  return (
    <Stack spacing={{ xs: 2, md: 3 }}>
      <MarketPulse pulse={pulse} isFetching={historyFetching} />
      <SeasonCalendar calendar={calendar} isFetching={latestFetching} />
      <BudgetFinder offers={packages} isFetching={latestFetching} />
      <OperatorSeasonLines seasons={seasons} isFetching={historyFetching} />
    </Stack>
  );
};
