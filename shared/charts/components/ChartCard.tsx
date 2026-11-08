"use client";

import { useState, type ReactNode } from "react";
import { Paper, Stack, Typography, ToggleButton, ToggleButtonGroup, Box } from "@mui/material";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

export interface TableColumn<T> {
  header: string;
  numeric?: boolean;
  render: (row: T) => ReactNode;
}

interface ChartCardProps<T> {
  title: string;
  subtitle?: string;
  isEmpty?: boolean;
  emptyMessage?: string;
  isFetching?: boolean;
  tableRows?: T[];
  tableColumns?: TableColumn<T>[];
  children: ReactNode;
}

export const ChartCard = <T,>({
  title,
  subtitle,
  isEmpty = false,
  emptyMessage,
  isFetching = false,
  tableRows,
  tableColumns,
  children,
}: ChartCardProps<T>) => {
  const t = useTranslations("analytics.card");
  const [view, setView] = useState<"chart" | "table">("chart");
  const hasTable = Boolean(tableRows && tableColumns);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <Paper sx={{ p: 2.5 }}>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="subtitle1" fontWeight={600}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          {hasTable && (
            <ToggleButtonGroup
              size="small"
              exclusive
              value={view}
              onChange={(_, next) => next && setView(next)}
              aria-label={t("viewGroup", { title })}
            >
              <ToggleButton value="chart" aria-label={t("chartView")} sx={{ px: 1.5, py: 0.25, fontSize: 12 }}>
                {t("chart")}
              </ToggleButton>
              <ToggleButton value="table" aria-label={t("tableView")} sx={{ px: 1.5, py: 0.25, fontSize: 12 }}>
                {t("table")}
              </ToggleButton>
            </ToggleButtonGroup>
          )}
        </Stack>

        <Box sx={{ mt: 2, opacity: isFetching ? 0.55 : 1, transition: "opacity 150ms linear" }}>
          {isEmpty ? (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                {emptyMessage ?? t("empty")}
              </Typography>
            </Box>
          ) : view === "chart" ? (
            children
          ) : (
            <DataTable rows={tableRows ?? []} columns={tableColumns ?? []} />
          )}
        </Box>
      </Paper>
    </motion.div>
  );
};

const DataTable = <T,>({ rows, columns }: { rows: T[]; columns: TableColumn<T>[] }) => {
  return (
    <Box sx={{ maxHeight: 320, overflow: "auto" }}>
      <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <Box component="thead">
          <Box component="tr">
            {columns.map((column) => (
              <Box
                component="th"
                key={column.header}
                scope="col"
                sx={{
                  textAlign: column.numeric ? "right" : "left",
                  p: 1,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  color: "text.secondary",
                  fontWeight: 600,
                  position: "sticky",
                  top: 0,
                  bgcolor: "background.paper",
                }}
              >
                {column.header}
              </Box>
            ))}
          </Box>
        </Box>
        <Box component="tbody">
          {rows.map((row, i) => (
            <Box component="tr" key={i}>
              {columns.map((column) => (
                <Box
                  component="td"
                  key={column.header}
                  sx={{
                    textAlign: column.numeric ? "right" : "left",
                    fontVariantNumeric: column.numeric ? "tabular-nums" : undefined,
                    p: 1,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  {column.render(row)}
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};
