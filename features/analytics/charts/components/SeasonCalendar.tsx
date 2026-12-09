"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { interpolateLab } from "d3-interpolate";
import { motion } from "framer-motion";
import { useFormatter, useTranslations } from "next-intl";
import { ChartCard, type TableColumn } from "@/shared/charts/components/ChartCard";
import { useChartColors } from "@/shared/charts/lib/palette";
import { useChartDimensions } from "@/shared/charts/hooks/useChartDimensions";
import { useChartMotion } from "@/shared/charts/hooks/useChartMotion";
import { bidi, count, eur, shortDate } from "@/shared/format/formatters";
import { CountryFlag } from "@/shared/flags/components/CountryFlag";
import { useResortCard } from "@/features/resorts/hooks/useResortCard";
import type { CalendarRow, SeasonCalendar as Calendar } from "@/features/analytics/lib/seasonCalendar";
import {
  CALENDAR_CELL_GAP_PX,
  CALENDAR_LABEL_WIDTH_PX,
  CALENDAR_MAX_CELL_PX,
  CALENDAR_MIN_CELL_PX,
  CALENDAR_MONTH_ROW_PX,
  CALENDAR_PHONE_BREAK_PX,
  CALENDAR_RAMP_FLOOR,
  CALENDAR_ROW_PX,
} from "@/features/analytics/constants";

interface Pick {
  resortKey: string;
  week: string;
}

const LEGEND_SWATCH_PX = 14;

export const SeasonCalendar = ({ calendar, isFetching }: { calendar: Calendar; isFetching: boolean }) => {
  const t = useTranslations("analytics.calendar");
  const format = useFormatter();
  const colors = useChartColors();
  const motionSpec = useChartMotion();
  const { ref, width } = useChartDimensions(720);
  const [picked, setPicked] = useState<Pick | null>(null);

  const { weeks, rows } = calendar;
  const phone = width < CALENDAR_PHONE_BREAK_PX;
  const labelWidth = phone ? CALENDAR_LABEL_WIDTH_PX.phone : CALENDAR_LABEL_WIDTH_PX.wide;
  const cell = Math.min(
    CALENDAR_MAX_CELL_PX,
    Math.max(CALENDAR_MIN_CELL_PX, Math.floor((width - labelWidth) / Math.max(weeks.length, 1)))
  );
  const gridWidth = cell * weeks.length;
  const gridHeight = CALENDAR_MONTH_ROW_PX + rows.length * CALENDAR_ROW_PX;

  const fill = useMemo(() => {
    const low = Math.log(calendar.low);
    const span = Math.max(Math.log(calendar.high) - low, 1e-6);
    const ramp = interpolateLab(colors.surface, colors.brand);
    return (price: number) => {
      const t01 = Math.min(1, Math.max(0, (Math.log(price) - low) / span));
      return ramp(CALENDAR_RAMP_FLOOR + (1 - CALENDAR_RAMP_FLOOR) * t01);
    };
  }, [calendar.low, calendar.high, colors.surface, colors.brand]);

  const months = useMemo(() => {
    const marks: { index: number; label: string }[] = [];
    let last = "";
    weeks.forEach((week, index) => {
      const month = week.slice(0, 7);
      if (month === last) return;
      last = month;
      marks.push({
        index,
        label: format.dateTime(new Date(`${week}T00:00:00Z`), { month: "short", timeZone: "UTC" }),
      });
    });
    return marks;
  }, [weeks, format]);

  const focus = useMemo(() => {
    const row = rows.find((entry) => entry.resortKey === picked?.resortKey);
    if (row && picked) return { row, week: picked.week, cell: row.cells.get(picked.week) ?? null };
    if (!calendar.cheapest) return null;
    return { row: calendar.cheapest.row, week: calendar.cheapest.cell.week, cell: calendar.cheapest.cell };
  }, [rows, picked, calendar.cheapest]);

  const strong = (chunks: ReactNode) => (
    <Box component="span" sx={{ color: colors.ink, fontWeight: 600 }}>
      {chunks}
    </Box>
  );

  const readout = () => {
    if (!focus) return null;
    const resort = bidi(focus.row.resort);
    const date = shortDate(focus.week);
    if (!focus.cell) return t.rich("readoutNone", { resort, date, b: strong });
    const isBest = focus.row.best.week === focus.week;
    return t.rich(isBest ? "readoutBest" : "readout", {
      resort,
      date,
      price: eur(Math.round(focus.cell.perNight)),
      operator: focus.cell.offer.brandName,
      b: strong,
    });
  };

  const tableColumns: TableColumn<CalendarRow>[] = [
    { header: t("colResort"), render: (row) => bidi(row.resort) },
    { header: t("colBestWeek"), render: (row) => shortDate(row.best.week) },
    { header: t("colFrom"), numeric: true, render: (row) => eur(Math.round(row.best.perNight)) },
    { header: t("colOperator"), render: (row) => row.best.offer.brandName },
    { header: t("colWeeks"), numeric: true, render: (row) => count(row.cells.size) },
  ];

  const labelSx = {
    height: CALENDAR_ROW_PX,
    display: "flex",
    alignItems: "center",
    gap: 0.75,
    paddingInlineEnd: "8px",
    minWidth: 0,
  } as const;

  return (
    <ChartCard
      title={t("title")}
      subtitle={t("subtitle")}
      isEmpty={rows.length === 0 || weeks.length === 0}
      emptyMessage={t("empty")}
      isFetching={isFetching}
      tableRows={rows}
      tableColumns={tableColumns}
    >
      <Box ref={ref} sx={{ width: "100%" }}>
        <Stack direction="row" dir="ltr" sx={{ width: "100%" }}>
          <Box sx={{ width: labelWidth, flex: "0 0 auto", pt: `${CALENDAR_MONTH_ROW_PX}px` }}>
            {rows.map((row) => (
              <Box key={row.resortKey} sx={labelSx}>
                <CountryFlag iso2={row.iso2} />
                <Box
                  component="button"
                  type="button"
                  onClick={() => useResortCard.getState().open(row.resortKey, row.resort)}
                  title={row.resort}
                  sx={{
                    all: "unset",
                    cursor: "pointer",
                    fontSize: 13,
                    lineHeight: 1.2,
                    color: colors.ink,
                    fontWeight: focus?.row.resortKey === row.resortKey ? 700 : 400,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    minWidth: 0,
                    "&:hover": { textDecoration: "underline" },
                    "&:focus-visible": { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
                  }}
                >
                  {row.resort}
                </Box>
              </Box>
            ))}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, overflowX: "auto", overflowY: "hidden", touchAction: "pan-x pan-y" }}>
            <Box
              component="svg"
              width={gridWidth}
              height={gridHeight}
              role="img"
              aria-label={t("aria", { resorts: rows.length, weeks: weeks.length })}
              sx={{ display: "block" }}
            >
              {months.map((month) => (
                <text
                  key={month.index}
                  x={month.index * cell + 1}
                  y={13}
                  fontSize={11}
                  fill={colors.muted}
                >
                  {month.label}
                </text>
              ))}

              {rows.map((row, rowIndex) => (
                <motion.g
                  key={row.resortKey}
                  initial={motionSpec.reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={motionSpec.draw(motionSpec.stagger(rowIndex) * 2)}
                >
                  {weeks.map((week, weekIndex) => {
                    const entry = row.cells.get(week);
                    const x = weekIndex * cell;
                    const y = CALENDAR_MONTH_ROW_PX + rowIndex * CALENDAR_ROW_PX;
                    const size = cell - CALENDAR_CELL_GAP_PX;
                    const height = CALENDAR_ROW_PX - CALENDAR_CELL_GAP_PX;
                    const isBest = row.best.week === week;
                    const isFocus = focus?.row.resortKey === row.resortKey && focus.week === week;
                    const choose = () => setPicked({ resortKey: row.resortKey, week });
                    return (
                      <g key={week} onPointerEnter={choose} onClick={choose} style={{ cursor: "pointer" }}>
                        <rect x={x} y={y} width={size} height={height} fill="transparent" />
                        {entry ? (
                          <rect
                            x={x + 1}
                            y={y + 1}
                            width={size - 2}
                            height={height - 2}
                            rx={4}
                            fill={fill(entry.perNight)}
                            stroke={isFocus ? colors.accent : isBest ? colors.ink : "none"}
                            strokeWidth={isFocus ? 2.5 : 2}
                          />
                        ) : (
                          <rect
                            x={x + size / 2 - 2}
                            y={y + height / 2 - 2}
                            width={4}
                            height={4}
                            rx={2}
                            fill={isFocus ? colors.accent : colors.grid}
                          />
                        )}
                      </g>
                    );
                  })}
                </motion.g>
              ))}
            </Box>
          </Box>
        </Stack>

        <Stack
          direction="row"
          alignItems="center"
          sx={{ flexWrap: "wrap", columnGap: 2, rowGap: 0.75, mt: 1.25 }}
        >
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Typography variant="caption" sx={{ color: colors.inkSecondary }}>
              {t("cheaper")}
            </Typography>
            <Box
              sx={{
                width: 72,
                height: 10,
                borderRadius: "3px",
                background: `linear-gradient(90deg, ${fill(calendar.low)}, ${fill(calendar.high)})`,
                border: `1px solid ${colors.grid}`,
              }}
            />
            <Typography variant="caption" sx={{ color: colors.inkSecondary }}>
              {t("dearer")}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Box
              sx={{
                width: LEGEND_SWATCH_PX,
                height: LEGEND_SWATCH_PX,
                borderRadius: "4px",
                bgcolor: fill(calendar.low),
                border: `2px solid ${colors.ink}`,
              }}
            />
            <Typography variant="caption" sx={{ color: colors.inkSecondary }}>
              {t("bestKey")}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 4, height: 4, borderRadius: "2px", bgcolor: colors.grid, mx: "5px" }} />
            <Typography variant="caption" sx={{ color: colors.inkSecondary }}>
              {t("noneKey")}
            </Typography>
          </Stack>
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} aria-live="polite">
          {readout()}
        </Typography>
      </Box>
    </ChartCard>
  );
};
