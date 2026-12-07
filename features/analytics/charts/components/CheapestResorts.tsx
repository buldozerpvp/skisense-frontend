"use client";

import { useMemo, useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { scaleBand, scaleLinear } from "d3-scale";
import { max as d3max } from "d3-array";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { AxisBottom, AxisLeftBand } from "@/shared/charts/components/Axes";
import { ChartCard, type TableColumn } from "@/shared/charts/components/ChartCard";
import { ChartTooltip, type TooltipState } from "@/shared/charts/components/ChartTooltip";
import { AnimatedNumber } from "@/shared/charts/components/AnimatedNumber";
import { useChartDimensions } from "@/shared/charts/hooks/useChartDimensions";
import { useChartMotion } from "@/shared/charts/hooks/useChartMotion";
import { useChartColors } from "@/shared/charts/lib/palette";
import { COLORS } from "@/shared/design/tokens";
import { bidi, count, eur, shortDate } from "@/shared/format/formatters";
import { getBrand } from "@/features/brands/constants";
import type { ResortLevel } from "@/features/analytics/lib/homeModel";

const MARGIN = { top: 10, right: 12, bottom: 44, left: 128 };
const NARROW_CHART_PX = 480;
const NARROW_LEFT_MARGIN_PX = 98;
const NARROW_NAME_CHARS = 13;
const WIDE_NAME_CHARS = 16;
const ROW_HEIGHT = 38;
const VALUE_LABEL_ROOM_PX = 118;
const VALUE_LABEL_GAP_PX = 8;

const asEur = (value: number) => eur(value);

const operatorName = (source: string) => getBrand(source)?.name ?? source;

export const CheapestResorts = ({
  levels,
  isFetching,
}: {
  levels: ResortLevel[];
  isFetching: boolean;
}) => {
  const t = useTranslations("analytics.cheapest");
  const colors = useChartColors();
  const { ref, width } = useChartDimensions(760);
  const { move, stagger } = useChartMotion();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const narrow = width < NARROW_CHART_PX;
  const left = narrow ? NARROW_LEFT_MARGIN_PX : MARGIN.left;
  const innerWidth = Math.max(width - left - MARGIN.right, 10);
  const plotWidth = Math.max(innerWidth - VALUE_LABEL_ROOM_PX, 10);
  const innerHeight = Math.max(levels.length * ROW_HEIGHT, 1);
  const height = innerHeight + MARGIN.top + MARGIN.bottom;

  const { xScale, yScale, labels } = useMemo(() => {
    const top = d3max(levels, (l) => l.typicalPerNight) ?? 1;

    return {
      xScale: scaleLinear().domain([0, top * 1.05]).range([0, plotWidth]).nice(),
      yScale: scaleBand<string>()
        .domain(levels.map((l) => l.resort))
        .range([0, innerHeight])
        .padding(0.34),
      labels: new Map(levels.map((l) => [l.resort, bidi(l.resort)])),
    };
  }, [levels, plotWidth, innerHeight]);

  const best = levels[0] ?? null;

  const tableColumns: TableColumn<ResortLevel>[] = [
    { header: t("colResort"), render: (l) => l.resort },
    { header: t("colCountry"), render: (l) => bidi(l.country) },
    { header: t("colOperator"), render: (l) => operatorName(l.cheapest.source) },
    { header: t("colDeparts"), render: (l) => shortDate(l.cheapest.departure) },
    { header: t("colNights"), numeric: true, render: (l) => l.cheapest.nights },
    { header: t("colTotal"), numeric: true, render: (l) => eur(l.cheapest.total) },
    { header: t("colPerNight"), numeric: true, render: (l) => eur(l.cheapestPerNight) },
    { header: t("colTypical"), numeric: true, render: (l) => eur(l.typicalPerNight) },
    { header: t("colOffers"), numeric: true, render: (l) => count(l.n) },
  ];

  return (
    <ChartCard
      title={t("title")}
      subtitle={t("subtitle")}
      isEmpty={levels.length === 0}
      emptyMessage={t("empty")}
      isFetching={isFetching}
      tableRows={levels}
      tableColumns={tableColumns}
    >
      {best && (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={{ xs: 0.5, sm: 2 }}
          alignItems={{ xs: "flex-start", sm: "baseline" }}
          sx={{
            mb: 2,
            px: 2,
            py: 1.5,
            borderRadius: 2,
            bgcolor: COLORS.frost,
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography variant="h4" fontWeight={800} sx={{ color: colors.brand, lineHeight: 1.1 }}>
            <AnimatedNumber value={best.cheapest.total} format={asEur} />
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t(best.cheapest.pax ? "bestPax" : "best", {
              resort: bidi(best.resort),
              nights: best.cheapest.nights,
              date: shortDate(best.cheapest.departure),
              operator: operatorName(best.cheapest.source),
              pax: best.cheapest.pax,
            })}
          </Typography>
        </Stack>
      )}

      <Box ref={ref} sx={{ position: "relative", width: "100%" }}>
        <svg
          width="100%"
          height={height}
          role="img"
          aria-label={t("aria", { count: levels.length })}
        >
          <g transform={`translate(${left}, ${MARGIN.top})`}>
            <AxisLeftBand scale={yScale} labels={labels} maxChars={narrow ? NARROW_NAME_CHARS : WIDE_NAME_CHARS} />

            {levels.map((level, i) => {
              const y = (yScale(level.resort) ?? 0) + yScale.bandwidth() / 2;
              const from = xScale(level.cheapestPerNight);
              const to = xScale(level.typicalPerNight);
              const bandHeight = Math.min(yScale.bandwidth(), 16);
              const barEnd = from + Math.max(to - from, bandHeight);
              const isBest = i === 0;

              return (
                <g
                  key={level.resort}
                  onMouseEnter={() =>
                    setTooltip({
                      x: to,
                      y: y + MARGIN.top,
                      content: (
                        <>
                          <strong>{bidi(level.resort)}</strong> · {bidi(level.country)}
                          <br />
                          {t.rich("tipCheapest", {
                            price: eur(level.cheapest.total),
                            nights: level.cheapest.nights,
                            b: (chunks) => <strong>{chunks}</strong>,
                          })}
                          <br />
                          {t("tipDeparts", {
                            operator: operatorName(level.cheapest.source),
                            date: shortDate(level.cheapest.departure),
                          })}
                          {level.cheapest.hotel ? (
                            <>
                              <br />
                              {bidi(level.cheapest.hotel)}
                            </>
                          ) : null}
                          <br />
                          <span style={{ color: colors.inkSecondary }}>
                            {t("tipTypical", {
                              price: eur(level.cheapestPerNight),
                              typical: eur(level.typicalPerNight),
                              count: level.n,
                            })}
                          </span>
                        </>
                      ),
                    })
                  }
                  onMouseLeave={() => setTooltip(null)}
                >
                  <rect
                    x={0}
                    y={y - ROW_HEIGHT / 2}
                    width={innerWidth}
                    height={ROW_HEIGHT}
                    fill="transparent"
                  />

                  <motion.rect
                    x={from}
                    y={y - bandHeight / 2}
                    height={bandHeight}
                    rx={bandHeight / 2}
                    initial={{ width: 0 }}
                    animate={{ width: Math.max(to - from, bandHeight) }}
                    transition={move(stagger(i))}
                    fill={COLORS.ice}
                  />

                  <motion.circle
                    cy={y}
                    initial={{ cx: 0, opacity: 0 }}
                    animate={{ cx: from, opacity: 1 }}
                    transition={move(stagger(i))}
                    r={isBest ? 7 : 5.5}
                    fill={isBest ? COLORS.accent : colors.brand}
                    stroke={colors.surface}
                    strokeWidth={2}
                  />

                  <motion.text
                    initial={{ x: VALUE_LABEL_GAP_PX, opacity: 0 }}
                    animate={{ x: barEnd + VALUE_LABEL_GAP_PX, opacity: 1 }}
                    transition={move(stagger(i))}
                    y={y}
                    dy="0.32em"
                    fontSize={12.5}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    <tspan fontWeight={isBest ? 800 : 700} fill={isBest ? COLORS.accent : colors.ink}>
                      {eur(level.cheapest.total)}
                    </tspan>
                    <tspan fontSize={11} fill={colors.muted}>
                      {` · ${t("nights", { count: level.cheapest.nights })}`}
                    </tspan>
                  </motion.text>
                </g>
              );
            })}

            <AxisBottom
              scale={xScale}
              width={innerWidth}
              y={innerHeight}
              tickCount={innerWidth < 420 ? 3 : 5}
              format={((v: number) => eur(v)) as never}
              label={t("axis")}
            />
          </g>
        </svg>
        <ChartTooltip tooltip={tooltip} containerWidth={width} />
      </Box>
    </ChartCard>
  );
};
