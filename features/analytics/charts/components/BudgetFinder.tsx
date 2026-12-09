"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Box, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { ChartCard, type TableColumn } from "@/shared/charts/components/ChartCard";
import { useChartColors } from "@/shared/charts/lib/palette";
import { useChartMotion } from "@/shared/charts/hooks/useChartMotion";
import { bidi, count, eur, shortDate } from "@/shared/format/formatters";
import { CountryFlag } from "@/shared/flags/components/CountryFlag";
import { useResortCard } from "@/features/resorts/hooks/useResortCard";
import type { Offer } from "@/features/offers/lib/offerModel";
import {
  answerBudget,
  budgetRange,
  STAY_LENGTHS,
  type BudgetResort,
  type StayLength,
} from "@/features/analytics/lib/budgetFinder";
import { BUDGET_BAR_HEIGHT_PX, BUDGET_PARTY, BUDGET_STEP_EUR } from "@/features/analytics/constants";

const TAP_TARGET_PX = 40;

export const BudgetFinder = ({ offers, isFetching }: { offers: Offer[]; isFetching: boolean }) => {
  const t = useTranslations("analytics.budget");
  const colors = useChartColors();
  const motionSpec = useChartMotion();
  const range = useMemo(() => budgetRange(offers), [offers]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [stay, setStay] = useState<StayLength>("any");

  const budget = range ? Math.min(range.max, Math.max(range.min, chosen ?? range.initial)) : 0;
  const answer = useMemo(() => answerBudget(offers, budget, stay), [offers, budget, stay]);
  const widest = Math.max(1, ...answer.rows.map((row) => row.count));

  const strong = (chunks: ReactNode) => (
    <Box component="span" sx={{ color: colors.ink, fontWeight: 600 }}>
      {chunks}
    </Box>
  );

  const tableColumns: TableColumn<BudgetResort>[] = [
    { header: t("colResort"), render: (row) => bidi(row.resort) },
    { header: t("colPackages"), numeric: true, render: (row) => count(row.count) },
    { header: t("colFrom"), numeric: true, render: (row) => eur(row.cheapest.total) },
    { header: t("colOperator"), render: (row) => row.cheapest.brandName },
    { header: t("colDeparts"), render: (row) => shortDate(row.cheapest.departure) },
  ];

  return (
    <ChartCard
      title={t("title")}
      subtitle={t("subtitle", { pax: BUDGET_PARTY })}
      isEmpty={!range}
      emptyMessage={t("empty")}
      isFetching={isFetching}
      tableRows={answer.rows}
      tableColumns={tableColumns}
    >
      {range && (
        <Box>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" spacing={2}>
            <Typography component="label" htmlFor="budget-finder-slider" variant="body2" color="text.secondary">
              {t("upTo", { pax: BUDGET_PARTY })}
            </Typography>
            <Typography component="output" htmlFor="budget-finder-slider" variant="h5" className="tabular" sx={{ fontWeight: 800 }}>
              {eur(budget)}
            </Typography>
          </Stack>
          <Box sx={{ px: 1 }}>
            <Slider
              id="budget-finder-slider"
              value={budget}
              min={range.min}
              max={range.max}
              step={BUDGET_STEP_EUR}
              onChange={(_, value) => setChosen(value as number)}
              getAriaValueText={(value) => eur(value)}
              aria-label={t("sliderLabel", { pax: BUDGET_PARTY })}
              sx={{ py: 2 }}
            />
          </Box>

          <ToggleButtonGroup
            exclusive
            size="small"
            value={stay}
            onChange={(_, next: StayLength | null) => next && setStay(next)}
            aria-label={t("stayLabel")}
            sx={{ display: "flex", mb: 2 }}
          >
            {STAY_LENGTHS.map((length) => (
              <ToggleButton
                key={length}
                value={length}
                sx={{ flex: 1, minHeight: TAP_TARGET_PX, textTransform: "none", fontSize: 13 }}
              >
                {t(`stay.${length}`)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }} aria-live="polite">
            {answer.offers === 0
              ? t("nothing", { pax: BUDGET_PARTY })
              : t.rich("summary", { offers: answer.offers, resorts: answer.resorts, b: strong })}
          </Typography>

          <Stack spacing={1.25} component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {answer.rows.map((row) => (
              <motion.li
                key={row.resortKey}
                layout="position"
                transition={motionSpec.reorder()}
                style={{ listStyle: "none" }}
              >
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
                  <CountryFlag iso2={row.iso2} />
                  <Box
                    component="button"
                    type="button"
                    onClick={() => useResortCard.getState().open(row.resortKey, row.resort)}
                    sx={{
                      all: "unset",
                      cursor: "pointer",
                      fontSize: 14,
                      fontWeight: 600,
                      color: colors.ink,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      minWidth: 0,
                      flex: 1,
                      "&:hover": { textDecoration: "underline" },
                      "&:focus-visible": { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
                    }}
                  >
                    {row.resort}
                  </Box>
                  <Typography variant="caption" className="tabular" sx={{ color: colors.inkSecondary, flex: "0 0 auto" }}>
                    {t("rowValue", { count: row.count, price: eur(row.cheapest.total) })}
                  </Typography>
                </Stack>
                <Box
                  sx={{
                    mt: 0.5,
                    height: BUDGET_BAR_HEIGHT_PX,
                    borderRadius: `${BUDGET_BAR_HEIGHT_PX / 2}px`,
                    bgcolor: colors.neutralSoft,
                    overflow: "hidden",
                  }}
                >
                  <motion.div
                    initial={motionSpec.reduced ? false : { width: "0%" }}
                    animate={{ width: `${(row.count / widest) * 100}%` }}
                    transition={motionSpec.move()}
                    style={{ height: "100%", borderRadius: BUDGET_BAR_HEIGHT_PX / 2, background: colors.brand }}
                  />
                </Box>
              </motion.li>
            ))}
          </Stack>
        </Box>
      )}
    </ChartCard>
  );
};
