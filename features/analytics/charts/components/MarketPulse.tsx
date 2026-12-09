"use client";

import { useMemo, useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  ChartCard,
  type TableColumn,
} from "@/shared/charts/components/ChartCard";
import { useChartColors } from "@/shared/charts/lib/palette";
import { useChartDimensions } from "@/shared/charts/hooks/useChartDimensions";
import { useChartMotion } from "@/shared/charts/hooks/useChartMotion";
import { count, ltr, shortDate } from "@/shared/format/formatters";
import type {
  MarketPulse as Pulse,
  PulseNight,
} from "@/features/analytics/lib/marketPulse";
import {
  PULSE_BAR_SHARE,
  PULSE_HEIGHT_PX,
  PULSE_INDEX_SHARE,
  PULSE_MARGIN,
} from "@/features/analytics/constants";

const CLIP_ID = "market-pulse-reveal";

const LegendKey = ({
  color,
  label,
  line: isLine = false,
}: {
  color: string;
  label: string;
  line?: boolean;
}) => {
  const colors = useChartColors();
  return (
    <Stack direction="row" spacing={0.75} alignItems="center">
      <Box
        sx={{
          width: isLine ? 14 : 8,
          height: isLine ? 3 : 10,
          borderRadius: "2px",
          bgcolor: color,
        }}
      />
      <Typography variant="caption" sx={{ color: colors.inkSecondary }}>
        {label}
      </Typography>
    </Stack>
  );
};

const Headline = ({ pulse }: { pulse: Pulse }) => {
  const t = useTranslations("analytics.pulse");
  const colors = useChartColors();
  const last = pulse.nights[pulse.nights.length - 1];
  const change = last.index - 100;
  const since = shortDate(pulse.baseDay ?? pulse.nights[0].day);
  const flat = Math.abs(change) < 0.05;
  const tone = flat ? colors.ink : change < 0 ? colors.drop : colors.rise;
  const amount = ltr(`${Math.abs(change).toFixed(1)}%`);

  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography
        variant="h6"
        component="p"
        sx={{ fontWeight: 700, lineHeight: 1.3 }}
      >
        {flat
          ? t("headlineFlat", { date: since })
          : t.rich(change < 0 ? "headlineDown" : "headlineUp", {
              date: since,
              amount,
              b: (chunks) => (
                <Box component="span" sx={{ color: tone }}>
                  {chunks}
                </Box>
              ),
            })}
      </Typography>
    </Box>
  );
};

export const MarketPulse = ({
  pulse,
  isFetching,
}: {
  pulse: Pulse;
  isFetching: boolean;
}) => {
  const t = useTranslations("analytics.pulse");
  const colors = useChartColors();
  const motionSpec = useChartMotion();
  const { ref, width } = useChartDimensions(640);
  const [picked, setPicked] = useState<string | null>(null);

  const nights = pulse.nights;
  const innerWidth = Math.max(
    width - PULSE_MARGIN.left - PULSE_MARGIN.right,
    10,
  );
  const innerHeight = PULSE_HEIGHT_PX - PULSE_MARGIN.top - PULSE_MARGIN.bottom;
  const indexBottom = innerHeight * (1 - PULSE_BAR_SHARE) - 8;
  const baseline =
    innerHeight * (1 - PULSE_BAR_SHARE) +
    innerHeight * PULSE_BAR_SHARE * (1 - PULSE_INDEX_SHARE) +
    4;
  const upRoom = baseline - indexBottom - 12;
  const downRoom = innerHeight - baseline;

  const geometry = useMemo(() => {
    const slot = innerWidth / Math.max(nights.length, 1);
    const values = nights.map((night) => night.index);
    const low = Math.min(100, ...values);
    const high = Math.max(100, ...values);
    const pad = Math.max((high - low) * 0.12, 0.4);
    const indexScale = scaleLinear()
      .domain([low - pad, high + pad])
      .range([indexBottom, 0]);
    const most = Math.max(
      1,
      ...nights.map((night) => Math.max(night.cheaper, night.dearer)),
    );
    const upScale = scaleLinear().domain([0, most]).range([0, upRoom]);
    const downScale = scaleLinear().domain([0, most]).range([0, downRoom]);
    const centre = (i: number) => slot * i + slot / 2;
    const path =
      line<PulseNight>()
        .x((_, i) => centre(i))
        .y((night) => indexScale(night.index))(nights) ?? "";
    return { slot, indexScale, upScale, downScale, centre, path };
  }, [nights, innerWidth, indexBottom, upRoom, downRoom]);

  const shown: PulseNight | undefined =
    nights.find((night) => night.day === picked) ?? nights[nights.length - 1];
  const shownAt = shown ? nights.indexOf(shown) : -1;
  const barWidth = Math.max(1.5, geometry.slot * 0.7);
  const labelled =
    nights.length > 2
      ? [0, Math.floor((nights.length - 1) / 2), nights.length - 1]
      : nights.map((_, i) => i);

  const tableRows = useMemo(() => nights.slice().reverse(), [nights]);
  const tableColumns: TableColumn<PulseNight>[] = [
    { header: t("colNight"), render: (night) => shortDate(night.day) },
    {
      header: t("colCheaper"),
      numeric: true,
      render: (night) => count(night.cheaper),
    },
    {
      header: t("colDearer"),
      numeric: true,
      render: (night) => count(night.dearer),
    },
    {
      header: t("colRechecked"),
      numeric: true,
      render: (night) => count(night.matched),
    },
    {
      header: t("colIndex"),
      numeric: true,
      render: (night) => night.index.toFixed(1),
    },
  ];

  return (
    <ChartCard
      title={t("title")}
      subtitle={t("subtitle")}
      isEmpty={nights.length < 2}
      emptyMessage={t("empty")}
      isFetching={isFetching}
      tableRows={tableRows}
      tableColumns={tableColumns}
    >
      {nights.length >= 2 && <Headline pulse={pulse} />}
      <Box ref={ref} sx={{ width: "100%" }}>
        <Box
          component="svg"
          width={width}
          height={PULSE_HEIGHT_PX}
          role="img"
          aria-label={t("aria", { count: nights.length })}
          sx={{ display: "block", touchAction: "pan-y" }}
        >
          <defs>
            <clipPath id={CLIP_ID}>
              <motion.rect
                x={0}
                y={-PULSE_MARGIN.top}
                height={PULSE_HEIGHT_PX}
                initial={{ width: motionSpec.reduced ? innerWidth + 4 : 0 }}
                animate={{ width: innerWidth + 4 }}
                transition={
                  motionSpec.reduced
                    ? motionSpec.instant
                    : { ...motionSpec.draw(0.1), duration: 1.2 }
                }
              />
            </clipPath>
          </defs>
          <g transform={`translate(${PULSE_MARGIN.left}, ${PULSE_MARGIN.top})`}>
            <line
              x1={0}
              x2={innerWidth}
              y1={geometry.indexScale(100)}
              y2={geometry.indexScale(100)}
              stroke={colors.axis}
              strokeDasharray="3 4"
            />
            <text
              x={-8}
              y={geometry.indexScale(100) + 4}
              textAnchor="end"
              fontSize={11}
              fill={colors.muted}
            >
              100
            </text>
            <line
              x1={0}
              x2={innerWidth}
              y1={baseline}
              y2={baseline}
              stroke={colors.grid}
            />

            {shownAt >= 0 && (
              <rect
                x={geometry.slot * shownAt}
                y={0}
                width={geometry.slot}
                height={innerHeight}
                fill={colors.neutralSoft}
                opacity={0.8}
              />
            )}

            <g clipPath={`url(#${CLIP_ID})`}>
              {nights.map((night, i) => {
                const x = geometry.centre(i) - barWidth / 2;
                const up = geometry.upScale(night.dearer);
                const down = geometry.downScale(night.cheaper);
                return (
                  <g key={night.day}>
                    <rect
                      x={x}
                      y={baseline - up}
                      width={barWidth}
                      height={up}
                      fill={colors.rise}
                      rx={1}
                    />
                    <rect
                      x={x}
                      y={baseline}
                      width={barWidth}
                      height={down}
                      fill={colors.drop}
                      rx={1}
                    />
                  </g>
                );
              })}
              <path
                d={geometry.path}
                fill="none"
                stroke={colors.brand}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {shown && (
                <circle
                  cx={geometry.centre(shownAt)}
                  cy={geometry.indexScale(shown.index)}
                  r={4}
                  fill={colors.surface}
                  stroke={colors.brand}
                  strokeWidth={2}
                />
              )}
            </g>

            <text
              x={innerWidth + 6}
              y={
                geometry.indexScale(nights[nights.length - 1]?.index ?? 100) + 4
              }
              fontSize={12}
              fontWeight={700}
              fill={colors.brand}
            >
              {(nights[nights.length - 1]?.index ?? 100).toFixed(1)}
            </text>

            {labelled.map((i) => (
              <text
                key={nights[i].day}
                x={geometry.centre(i)}
                y={innerHeight + 18}
                textAnchor={
                  i === 0 ? "start" : i === nights.length - 1 ? "end" : "middle"
                }
                fontSize={11}
                fill={colors.muted}
              >
                {shortDate(nights[i].day)}
              </text>
            ))}

            {nights.map((night, i) => (
              <rect
                key={night.day}
                x={geometry.slot * i}
                y={0}
                width={geometry.slot}
                height={innerHeight}
                fill="transparent"
                onPointerEnter={() => setPicked(night.day)}
                onClick={() => setPicked(night.day)}
              />
            ))}
          </g>
        </Box>
      </Box>
      <Stack
        direction="row"
        sx={{ flexWrap: "wrap", columnGap: 2, rowGap: 0.5, mt: 0.5 }}
      >
        <LegendKey color={colors.rise} label={t("dearer")} />
        <LegendKey color={colors.drop} label={t("cheaper")} />
        <LegendKey color={colors.brand} label={t("indexKey")} line />
      </Stack>
      {nights.length >= 2 && shown && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1 }}
          aria-live="polite"
        >
          {t.rich("readout", {
            date: shortDate(shown.day),
            cheaper: shown.cheaper,
            dearer: shown.dearer,
            index: shown.index.toFixed(1),
            b: (chunks) => (
              <Box component="span" sx={{ color: colors.ink, fontWeight: 600 }}>
                {chunks}
              </Box>
            ),
          })}
        </Typography>
      )}
    </ChartCard>
  );
};
