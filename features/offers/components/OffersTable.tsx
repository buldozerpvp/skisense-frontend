"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MaterialReactTable,
  useMaterialReactTable,
  MRT_ShowHideColumnsButton,
  MRT_ToggleFullScreenButton,
  type MRT_ColumnDef,
  type MRT_ColumnFiltersState,
  type MRT_PaginationState,
  type MRT_SortingState,
  type MRT_VisibilityState,
} from "material-react-table";
import { MRT_Localization_EN } from "material-react-table/locales/en";
import { MRT_Localization_HE } from "material-react-table/locales/he";
import { MRT_Localization_RU } from "material-react-table/locales/ru";
import { MRT_Localization_FR } from "material-react-table/locales/fr";
import { MRT_Localization_ES } from "material-react-table/locales/es";
import { MRT_Localization_PT } from "material-react-table/locales/pt";
import { useLocale, useTranslations } from "next-intl";
import {
  Box,
  Chip,
  Typography,
  MenuItem,
  TextField,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import { COLORS } from "@/shared/design/tokens";
import styles from "@/features/offers/components/OffersTable.module.css";
import {
  fitsParty,
  paxOf,
  pricePerPerson,
  totalPrice,
  type PartyChoice,
} from "@/features/offers/lib/pricing";
import { countryBadge } from "@/features/offers/lib/countryBadge";
import { CountryFlag } from "@/shared/flags/components/CountryFlag";
import { OfferIcon } from "@/features/offers/components/OfferIcon";
import { useResortCard } from "@/features/resorts/hooks/useResortCard";
import { FLIGHT_STATES, flightLabel, flightStatus, inclusionNote, type FlightStatus } from "@/features/offers/inclusions/lib/packageInclusions";
import { BOARD_ORDER, boardFor, boardLabel, type BoardBasis } from "@/features/offers/inclusions/lib/board";
import {
  DEFAULT_PROPERTY_TYPES,
  PROPERTY_TYPES,
  propertyTypeLabel,
  hotelLabelOf,
  hotelLabels,
  propertyTypeOf,
} from "@/features/offers/lib/hotelLabels";
import { MemoMultiSelectFilter, isOneOf } from "@/features/offers/filtering/components/MultiSelectFilter";
import { count, eur, pct as formatPct, shortDate, weekdayShort } from "@/shared/format/formatters";
import { buildSeriesIndex, offerKey } from "@/features/analytics/lib/deriveSeries";
import { useChartColors, changeColor } from "@/shared/charts/lib/palette";
import { PriceSparkline, type SparklinePoint } from "@/features/offers/components/PriceSparkline";
import {
  COLUMN_ORDER,
  COLUMN_WIDTH,
  BOTTOM_BAR_MIN_PX,
  ROW_HEIGHT_PX,
  ROW_OVERSCAN,
  GLASS_BLUR,
  FILTER_ROW_ATTR,
  PAGE_SIZE,
  PINNED_COLUMNS,
  SCROLL_CHUNK,
  SCROLL_REACH_PX,
  PRICE_COLUMNS,
  PRICE_TINT_PCT,
  UNCHANGED_PCT,
} from "@/features/offers/constants";
import { matchesWords, queryWords, searchHaystack } from "@/features/offers/lib/offerSearch";
import { useAllOffers, useLatestOffers } from "@/features/prices/hooks/usePrices";
import { TableOfferPanel } from "@/features/offers/components/TableOfferPanel";
import { useOpenOffer } from "@/features/offers/hooks/useOpenOffer";
import { FiltersToggle } from "@/features/offers/components/FiltersToggle";
import { TableSearch } from "@/features/offers/components/TableSearch";
import { useFilterRow } from "@/features/offers/hooks/useFilterRow";
import { filterRowPaperSx } from "@/features/offers/lib/filterRowSx";
import { tableBodySx } from "@/features/offers/lib/tableBodySx";
import { useOffersBrowsing } from "@/features/offers/hooks/useOffersBrowsing";
import { BRANDS, getBrand } from "@/features/brands/constants";
import type { OfferStatus, PriceRow } from "@/features/prices/lib/priceTypes";
import { MemoDateRangeFilter, isWithinDateRange, type DateRangeValue } from "@/features/offers/filtering/components/DateRangeFilter";
import {
  MemoNumberRangeFilter,
  isWithinNumberRange,
  type NumberRangeValue,
} from "@/features/offers/filtering/components/NumberRangeFilter";
import { FilterTemplateBar } from "@/features/offers/filtering/components/FilterTemplateBar";
import {
  buildBuiltInTemplates,
  deleteTemplate,
  loadActiveTemplateId,
  loadSavedTemplates,
  saveTemplate,
  storeActiveTemplateId,
  type FilterTemplate,
} from "@/features/offers/filtering/lib/filterTemplates";

type BrandedPriceRow = PriceRow & { brandSlug: string };

const STATUS_COLOR: Record<OfferStatus, "success" | "warning" | "default"> = {
  green: "success",
  orange: "warning",
  default: "default",
};

const STATUS_VALUES = Object.keys(STATUS_COLOR) as OfferStatus[];

const MRT_LOCALIZATION = {
  en: MRT_Localization_EN,
  he: MRT_Localization_HE,
  ru: MRT_Localization_RU,
  fr: MRT_Localization_FR,
  es: MRT_Localization_ES,
  pt: MRT_Localization_PT,
  ca: MRT_Localization_ES,
};

const DEFAULT_SORTING: MRT_SortingState = [{ id: "date", desc: false }];

const DEFAULT_FILTERS: MRT_ColumnFiltersState = [
  { id: "propertyType", value: DEFAULT_PROPERTY_TYPES },
  { id: "flights", value: ["included"] satisfies FlightStatus[] },
];

const DAY_MS = 86_400_000;

const addDays = (date: string, days: number): string => {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
};

const resolveNights = (row: BrandedPriceRow): number | undefined => {
  return row.nights ?? getBrand(row.brandSlug)?.defaultNights;
};

const BRAND_OPTIONS = BRANDS.map((b) => ({ label: b.name, value: b.slug }));
const priceBlockSx = (columnId: string, surface: "head" | "body") => {
  if (!PRICE_COLUMNS.includes(columnId)) return {};
  const tint = PRICE_TINT_PCT[surface];
  return {
    textAlign: "center" as const,
    ...(surface === "body" ? { justifyContent: "center" } : {}),
    bgcolor:
      surface === "head"
        ? `color-mix(in srgb, ${COLORS.brand} ${tint}%, ${COLORS.frost})`
        : `color-mix(in srgb, ${COLORS.brand} ${tint}%, transparent)`,
    boxShadow:
      columnId === "total"
        ? `inset 1px 0 0 ${COLORS.borderStrong}, inset -1px 0 0 ${COLORS.inkFaint}`
        : `inset -1px 0 0 ${COLORS.borderStrong}`,
  };
};

const pinnedSx = (columnId: string, surface: "head" | "body") => {
  if (!PINNED_COLUMNS.includes(columnId)) return {};
  return {
    bgcolor: surface === "head" ? COLORS.frost : "inherit",
    ...(surface === "body" ? { backdropFilter: GLASS_BLUR } : {}),
    opacity: 1,
    zIndex: surface === "head" ? 4 : 3,
    '&[data-pinned="true"]': { "&:before": { backgroundColor: "transparent", boxShadow: "none" } },
  };
};

const toOptions = (values: (string | undefined)[]): { label: string; value: string }[] => {
  return [...new Set(values.filter((v): v is string => Boolean(v)))]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({ label: value, value }));
};

export const OffersTable = () => {
  "use no memo";

  const t = useTranslations("offers");
  const locale = useLocale();
  const { data, isLoading } = useLatestOffers();
  const history = useAllOffers();
  const chartColors = useChartColors();
  const selectedBrands = useOffersBrowsing((s) => s.selectedBrands);
  const [searchText, setSearchText] = useState(() => useOffersBrowsing.getState().searchText);
  const onSearch = useCallback((text: string) => {
    useOffersBrowsing.getState().setSearchText(text);
    setSearchText(text);
  }, []);

  const [columnFilters, setColumnFilters] = useState<MRT_ColumnFiltersState>(DEFAULT_FILTERS);
  const [sorting, setSorting] = useState<MRT_SortingState>(DEFAULT_SORTING);
  const [party, setParty] = useState<PartyChoice>(2);
  const [templates, setTemplates] = useState<FilterTemplate[]>([]);
  const [activeTemplateId, setActiveTemplateId] = useState("");

  const brandRows = useMemo<BrandedPriceRow[]>(() => {
    const all: BrandedPriceRow[] =
      data?.flatMap((source) => source.data.map((row) => ({ ...row, brandSlug: source.source }))) ?? [];
    return selectedBrands.length > 0 ? all.filter((r) => selectedBrands.includes(r.brandSlug)) : all;
  }, [data, selectedBrands]);

  const haystacks = useMemo(() => {
    const byRow = new WeakMap<BrandedPriceRow, string>();
    for (const r of brandRows) {
      const badge = countryBadge(r.country);
      byRow.set(r, searchHaystack(r.resort, r.hotel, r.board, r.country, badge.english, badge.name, badge.code));
    }
    return byRow;
  }, [brandRows]);

  const searchWords = useMemo(() => queryWords(searchText), [searchText]);

  const matchingRows = useMemo<BrandedPriceRow[]>(() => {
    if (searchWords.length === 0) return brandRows;
    return brandRows.filter((r) => matchesWords(searchWords, haystacks.get(r) ?? ""));
  }, [brandRows, haystacks, searchWords]);

  const partyCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const row of matchingRows) {
      const pax = paxOf(row);
      counts.set(pax, (counts.get(pax) ?? 0) + 1);
    }
    return counts;
  }, [matchingRows]);

  const rows = useMemo(() => matchingRows.filter((row) => fitsParty(row, party)), [matchingRows, party]);


  const watchedByKey = useMemo(() => {
    if (!history.data) return new Map<string, { points: SparklinePoint[]; movePct: number | null }>();
    const index = buildSeriesIndex(history.data);
    const watched = new Map<string, { points: SparklinePoint[]; movePct: number | null }>();
    for (const [key, series] of index.byKey) {
      const points = series.points.map((point) => ({ day: point.day, total: point.priceEur }));
      const first = points[0]?.total ?? 0;
      const last = points[points.length - 1]?.total ?? 0;
      watched.set(key, {
        points,
        movePct: points.length > 1 && first > 0 ? ((last - first) / first) * 100 : null,
      });
    }
    return watched;
  }, [history.data]);

  const watchedFor = useCallback(
    (row: BrandedPriceRow) =>
      watchedByKey.get(offerKey(row.brandSlug, row.resortId, row.date, row.nights)) ?? null,
    [watchedByKey]
  );

  const boardOptions = useMemo(
    () => BOARD_ORDER.map((board) => ({ label: boardLabel(t, board), value: board })),
    [t]
  );
  const flightOptions = useMemo(
    () => FLIGHT_STATES.map((state) => ({ label: flightLabel(t, state), value: state })),
    [t]
  );
  const statusOptions = useMemo(
    () => STATUS_VALUES.map((value) => ({ label: t(`status.${value}`), value })),
    [t]
  );

  const resortOptions = useMemo(() => toOptions(brandRows.map((r) => r.resort)), [brandRows]);
  const countryOptions = useMemo(
    () => toOptions(brandRows.map((r) => r.country)),
    [brandRows]
  );
  const countryFilterOptions = useMemo(
    () =>
      countryOptions.map((o) => {
        const badge = countryBadge(o.value);
        return { ...o, label: badge.name };
      }),
    [countryOptions]
  );
  const labels = useMemo(() => hotelLabels(brandRows), [brandRows]);
  const hotelOptions = useMemo(
    () => toOptions(brandRows.map((r) => hotelLabelOf(r, labels))),
    [brandRows, labels]
  );
  const typeOptions = useMemo(() => {
    const present = new Set(brandRows.map((r) => propertyTypeOf(r)));
    return PROPERTY_TYPES
      .filter((type) => present.has(type))
      .map((type) => ({ label: propertyTypeLabel(t, type), value: type }));
  }, [brandRows, t]);
  const paxOptions = useMemo(
    () =>
      [...new Set(brandRows.map((r) => paxOf(r)))]
        .sort((a, b) => a - b)
        .map((n) => ({ label: t("units.people", { count: n }), value: String(n) })),
    [brandRows, t]
  );
  const nightsOptions = useMemo(
    () =>
      [...new Set(brandRows.map((r) => resolveNights(r)).filter((n): n is number => Boolean(n)))]
        .sort((a, b) => a - b)
        .map((n) => ({ label: t("units.nights", { count: n }), value: String(n) })),
    [brandRows, t]
  );

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const all = [...buildBuiltInTemplates(), ...loadSavedTemplates()];
    setTemplates(all);
    const lastUsed = loadActiveTemplateId();
    const match = all.find((t) => t.id === lastUsed);
    if (match) {
      setActiveTemplateId(match.id);
      setColumnFilters(match.columnFilters);
      setSorting(match.sorting);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const applyTemplate = useCallback(
    (id: string) => {
      setActiveTemplateId(id);
      storeActiveTemplateId(id);
      const template = templates.find((t) => t.id === id);
      if (!template) return;
      setColumnFilters(template.columnFilters);
      setSorting(template.sorting);
    },
    [templates]
  );

  const handleSave = useCallback(
    (name: string) => {
      const next = saveTemplate(name, columnFilters, sorting);
      setTemplates([...buildBuiltInTemplates(), ...next]);
      const saved = next.find((t) => t.name === name.trim());
      if (saved) {
        setActiveTemplateId(saved.id);
        storeActiveTemplateId(saved.id);
      }
    },
    [columnFilters, sorting]
  );

  const handleDelete = useCallback((id: string) => {
    const next = deleteTemplate(id);
    setTemplates([...buildBuiltInTemplates(), ...next]);
    setActiveTemplateId("");
    storeActiveTemplateId("");
  }, []);

  const handleClear = useCallback(() => {
    setColumnFilters(DEFAULT_FILTERS);
    setSorting(DEFAULT_SORTING);
    setActiveTemplateId("");
    storeActiveTemplateId("");
  }, []);

  const columns = useMemo<MRT_ColumnDef<BrandedPriceRow>[]>(
    () => [
      {
        accessorKey: "brandSlug",
        header: t("table.column.brand"),
        size: COLUMN_WIDTH["brand"],
        Cell: ({ cell }) => {
          const brand = getBrand(cell.getValue<string>());
          return (
            <span className={styles.brand}>
              {brand?.logoSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={brand.logoSrc} alt="" className={styles.brandLogo} loading="lazy" decoding="async" />
              ) : (
                <span className={styles.brandLogo} style={{ background: brand?.color }}>
                  {brand?.initials}
                </span>
              )}
              <span>{brand?.name ?? cell.getValue<string>()}</span>
            </span>
          );
        },
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => (
          <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={BRAND_OPTIONS} />
        ),
      },
      {
        accessorKey: "resort",
        header: t("table.column.resort"),
        sortingFn: "text",
        size: COLUMN_WIDTH["resort"],
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={resortOptions} />,
        Cell: ({ row }) => {
          const badge = countryBadge(row.original.country);
          return (
            <span className={styles.resort}>
              <button
                type="button"
                className={`${styles.resortButton} ${styles.oneLine}`}
                onClick={(event) => {
                  event.stopPropagation();
                  useResortCard.getState().open(row.original.resortKey, row.original.resort);
                }}
              >
                {row.original.resort}
              </button>
              <CountryFlag iso2={badge.iso2} title={badge.name} className={styles.countryFlag} />
            </span>
          );
        },
      },
      {
        id: "hotel",
        header: t("table.column.hotel"),
        sortingFn: "text",
        size: COLUMN_WIDTH["hotel"],
        accessorFn: (row) => hotelLabelOf(row, labels) ?? "",
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={hotelOptions} />,
        Cell: ({ row }) => {
          const { url } = row.original;
          const label = hotelLabelOf(row.original, labels) ?? "—";
          return url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className={`${styles.hotelLink} ${styles.oneLine}`} title={label}>
              {label}
            </a>
          ) : (
            <span className={styles.oneLine} title={label}>{label}</span>
          );
        },
      },
      {
        accessorKey: "country",
        header: t("table.column.country"),
        sortingFn: "text",
        size: COLUMN_WIDTH["country"],
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => (
          <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={countryFilterOptions} />
        ),
        Cell: ({ cell }) => {
          const badge = countryBadge(cell.getValue<string>());
          return (
            <span className={styles.inline}>
              <CountryFlag iso2={badge.iso2} />
              {badge.name}
            </span>
          );
        },
      },
      {
        accessorKey: "date",
        header: t("table.column.dates"),
        size: COLUMN_WIDTH["dates"],
        sortingFn: "basic",
        Cell: ({ row }) => {
          const { date } = row.original;
          const nights = resolveNights(row.original);
          return (
            <span>
              <span className={`tabular ${styles.w600}`}>
                {shortDate(date)}
                {nights ? ` ${locale === "he" ? "←" : "→"} ${shortDate(addDays(date, nights))}` : ""}
              </span>
              <span className={styles.caption}>{weekdayShort(date)}</span>
            </span>
          );
        },
        filterFn: (row, id, value) =>
          isWithinDateRange(row.getValue<string>(id), value as DateRangeValue | undefined),
        Filter: ({ column }) => <MemoDateRangeFilter column={column} value={column.getFilterValue()} />,
      },
      {
        id: "nights",
        header: t("table.column.nights"),
        size: COLUMN_WIDTH["nights"],
        accessorFn: (row) => resolveNights(row) ?? 0,
        Cell: ({ row }) => {
          const nights = resolveNights(row.original);
          return nights ? `${nights}` : "—";
        },
        sortingFn: "basic",
        filterFn: (row, id, value) => isOneOf(String(row.getValue<number>(id)), value),
        Filter: ({ column }) => <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={nightsOptions} />,
      },
      {
        id: "propertyType",
        header: t("table.column.type"),
        size: COLUMN_WIDTH["type"],
        accessorFn: (row) => propertyTypeOf(row),
        Cell: ({ row }) => {
          const type = propertyTypeOf(row.original);
          return (
            <span className={styles.inline}>
              <OfferIcon name={type} />
              {propertyTypeLabel(t, type)}
            </span>
          );
        },
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={typeOptions} />,
      },
      {
        id: "pax",
        header: t("table.column.pax"),
        size: COLUMN_WIDTH["pax"],
        accessorFn: (row) => paxOf(row),
        sortingFn: "basic",
        Cell: ({ row }) => {
          const pax = paxOf(row.original);
          return (
            <span className={styles.inline}>
              <OfferIcon name="people" />
              <span className="tabular">{pax}</span>
            </span>
          );
        },
        filterFn: (row, id, value) => isOneOf(String(row.getValue<number>(id)), value),
        Filter: ({ column }) => <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={paxOptions} />,
      },
      {
        id: "total",
        header: t("table.column.total"),
        size: COLUMN_WIDTH["total"],
        accessorFn: (row) => totalPrice(row),
        sortingFn: "basic",
        Cell: ({ row }) => (
          <span>
            <span className={`tabular ${styles.w700}`}>{eur(totalPrice(row.original))}</span>
            <span className={styles.caption}>{t("table.forPax", { count: paxOf(row.original) })}</span>
          </span>
        ),
        filterFn: (row, id, value) =>
          isWithinNumberRange(row.getValue<number>(id), value as NumberRangeValue | undefined),
        Filter: ({ column }) => <MemoNumberRangeFilter column={column} value={column.getFilterValue()} prefix="€" />,
      },
      {
        id: "perPerson",
        header: party === "any" ? t("table.column.each") : t("table.column.eachFor", { party }),
        size: COLUMN_WIDTH["perPerson"],
        accessorFn: (row) => pricePerPerson(row, party === "any" ? paxOf(row) : party),
        sortingFn: "basic",
        enableColumnFilter: false,
        Cell: ({ row }) => (
          <span className={`tabular ${styles.w600}`}>
            {eur(pricePerPerson(row.original, party === "any" ? paxOf(row.original) : party))}
            <span className={styles.caption}>{t("table.each")}</span>
          </span>
        ),
      },
      {
        id: "change",
        header: t("table.column.change"),
        size: COLUMN_WIDTH["change"],
        enableColumnFilter: false,
        accessorFn: (row) => watchedFor(row)?.movePct ?? null,
        sortingFn: (a, b, id) => {
          const left = a.getValue<number | null>(id);
          const right = b.getValue<number | null>(id);
          if (left === null) return right === null ? 0 : 1;
          if (right === null) return -1;
          return left - right;
        },
        Cell: ({ row }) => {
          if (history.isLoading) return <span className={`${styles.small} ${styles.faint}`}>…</span>;
          const watched = watchedFor(row.original);
          const move = watched?.movePct ?? null;
          const settled = move !== null && Math.abs(move) < UNCHANGED_PCT;
          const quiet = move === null || settled;
          if (settled) {
            return (
              <span className={`${styles.small} ${styles.faint}`} title={t("table.watched", { count: watched?.points.length ?? 0 })}>
                {t("table.noChange")}
              </span>
            );
          }
          return (
            <span
              className={styles.change}
              title={
                watched
                  ? t("table.watched", { count: watched.points.length })
                  : t("table.notWatched")
              }
            >
              <PriceSparkline points={watched?.points ?? []} movePct={move} />
              <span
                className={`tabular ${styles.small} ${quiet ? styles.faint : styles.w600}`}
                style={quiet ? undefined : { color: changeColor(move, chartColors) }}
              >
                {move === null ? "—" : formatPct(move)}
              </span>
            </span>
          );
        },
      },
      {
        id: "open",
        header: "",
        size: COLUMN_WIDTH["open"],
        enableSorting: false,
        enableColumnFilter: false,
        Cell: ({ row }) => {
          const { url, resort, hotel } = row.original;
          if (!url) return <span className={`${styles.small} ${styles.faint}`}>—</span>;
          return (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.openLink}
              title={t("table.openTitle")}
              aria-label={t("table.openAria", { name: hotel ?? resort })}
              onClick={(event) => event.stopPropagation()}
            >
              <OpenInNewRoundedIcon fontSize="small" />
            </a>
          );
        },
      },
      {
        id: "board",
        header: t("table.column.board"),
        size: COLUMN_WIDTH["board"],
        accessorFn: (row) => boardFor(row.brandSlug, row.board),
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => (
          <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={boardOptions} />
        ),
        Cell: ({ row }) => {
          const board = boardFor(row.original.brandSlug, row.original.board) as BoardBasis;
          return (
            <span
              className={`${styles.inline} ${styles.small} ${board === "unknown" ? styles.faint : ""}`}
              title={row.original.board ?? t("board.notStated")}
            >
              <OfferIcon name={board} />
              {boardLabel(t, board)}
            </span>
          );
        },
      },
      {
        id: "flights",
        header: t("table.column.flights"),
        size: COLUMN_WIDTH["flights"],
        accessorFn: (row) => flightStatus(row.brandSlug, row.flights),
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => (
          <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={flightOptions} />
        ),
        Cell: ({ row }) => {
          const state = flightStatus(row.original.brandSlug, row.original.flights);
          const colour =
            state === "included" ? COLORS.positive : state === "land-only" ? COLORS.inkMuted : COLORS.accent;
          return (
            <span
              className={`${styles.inline} ${styles.small}`}
              style={{ color: colour }}
              title={inclusionNote(t, row.original.brandSlug)}
            >
              <OfferIcon name={state === "included" ? "flight" : state === "land-only" ? "stay" : "unknown"} />
              {flightLabel(t, state)}
            </span>
          );
        },
      },
      {
        accessorKey: "status",
        header: t("table.column.status"),
        size: COLUMN_WIDTH["status"],
        filterFn: (row, id, value) => isOneOf(row.getValue<string>(id), value),
        Filter: ({ column }) => (
          <MemoMultiSelectFilter column={column} value={column.getFilterValue()} options={statusOptions} />
        ),
        Cell: ({ cell }) => {
          const status = cell.getValue<OfferStatus>();
          return <Chip label={t(`status.${status}`)} size="small" color={STATUS_COLOR[status]} variant="outlined" />;
        },
      },
    ],
    [
      resortOptions,
      countryFilterOptions,
      nightsOptions,
      hotelOptions,
      paxOptions,
      typeOptions,
      labels,
      party,
      watchedFor,
      history.isLoading,
      chartColors,
      boardOptions,
      flightOptions,
      statusOptions,
      t,
      locale,
    ]
  );

  const [columnVisibility, setColumnVisibility] = useState<MRT_VisibilityState>({
    brandSlug: true,
    country: true,
    pax: false,
    status: false,
  });

  const onBrandPage = selectedBrands.length === 1;
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setColumnVisibility((prev) =>
      prev.brandSlug === !onBrandPage ? prev : { ...prev, brandSlug: !onBrandPage }
    );
  }, [onBrandPage]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const [rowMode, setRowMode] = useState<"scroll" | "pages">("scroll");
  const [pagination, setPagination] = useState<MRT_PaginationState>({
    pageIndex: 0,
    pageSize: SCROLL_CHUNK,
  });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const resultShape = { rowMode, columnFilters, sorting, searchText, party };
  const [shownShape, setShownShape] = useState(resultShape);
  const shapeChanged = (Object.keys(resultShape) as (keyof typeof resultShape)[]).some(
    (key) => resultShape[key] !== shownShape[key]
  );
  if (shapeChanged) {
    setShownShape(resultShape);
    setPagination({ pageIndex: 0, pageSize: rowMode === "scroll" ? SCROLL_CHUNK : PAGE_SIZE });
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [rowMode, columnFilters, sorting, searchText, party]);

  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      if (rowMode !== "scroll") return;
      const el = event.currentTarget;
      if (el.scrollHeight - el.scrollTop - el.clientHeight > SCROLL_REACH_PX) return;
      setPagination((prev) =>
        prev.pageSize >= rows.length
          ? prev
          : { pageIndex: prev.pageIndex, pageSize: prev.pageSize + SCROLL_CHUNK }
      );
    },
    [rowMode, rows.length]
  );

  const table = useMaterialReactTable({
    localization: MRT_LOCALIZATION[locale],
    columns,
    data: rows,
    state: {
      isLoading,
      columnFilters,
      sorting,
      columnVisibility,
      showColumnFilters: true,
      pagination,
    },
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onShowColumnFiltersChange: (updater: boolean | ((prev: boolean) => boolean)) => {
      const filterRow = useFilterRow.getState();
      filterRow.setOpen(typeof updater === "function" ? updater(filterRow.open) : updater);
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    enableBottomToolbar: true,
    enableGrouping: true,
    enableColumnActions: false,
    enableGlobalFilter: false,
    autoResetPageIndex: false,
    enableColumnFilters: true,
    enableStickyHeader: true,
    enableRowVirtualization: true,
    rowVirtualizerOptions: {
      overscan: ROW_OVERSCAN,
      estimateSize: () => ROW_HEIGHT_PX,
      measureElement: () => ROW_HEIGHT_PX,
    },
    enableDensityToggle: false,
    enableColumnPinning: true,
    renderToolbarInternalActions: ({ table: instance }) => (
      <>
        <MRT_ShowHideColumnsButton table={instance} />
        <MRT_ToggleFullScreenButton table={instance} />
      </>
    ),
    enableColumnResizing: false,
    enableColumnDragging: false,
    enableColumnOrdering: false,
    layoutMode: "grid",
    initialState: {
      density: "compact",
      columnOrder: COLUMN_ORDER,
      columnPinning: { left: PINNED_COLUMNS },
    },
    muiTablePaperProps: {
      sx: {
        ...filterRowPaperSx,
        ...tableBodySx,
        position: "relative",
        isolation: "isolate",
        bgcolor: "transparent",
        backgroundImage: "none",
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          zIndex: -1,
          borderRadius: "inherit",
          bgcolor: COLORS.glass,
          backdropFilter: GLASS_BLUR,
          pointerEvents: "none",
        },
      },
    },
    muiTableContainerProps: { ref: scrollRef, onScroll: handleScroll, sx: { maxHeight: 560 } },
    muiTableHeadProps: { sx: { bgcolor: COLORS.frost, opacity: 1 } },
    muiTableHeadRowProps: { sx: { bgcolor: COLORS.frost } },
    muiTableHeadCellProps: ({ column }) => {
      const centred = PRICE_COLUMNS.includes(column.id);
      return {
        sx: {
          bgcolor: COLORS.frost,
          display: "flex",
          flexDirection: "column",
          px: 1.25,
          "& .Mui-TableHeadCell-Content": {
            width: "100%",
            ...(centred ? { justifyContent: "center" } : {}),
          },
          "& .Mui-TableHeadCell-Content-Labels": {
            width: centred ? "auto" : "100%",
            gap: 0.25,
            ...(centred ? { justifyContent: "center" } : {}),
          },
          "& .Mui-TableHeadCell-Content-Wrapper": {
            fontSize: 13.5,
            fontWeight: 700,
            letterSpacing: "0.01em",
            lineHeight: 1.25,
            overflow: "visible",
            textOverflow: "clip",
            ...(centred ? { textAlign: "center" as const } : {}),
          },
          "& .MuiInputBase-root": { fontSize: 13 },
          "& .MuiFormLabel-root": { fontSize: 12 },
          ...priceBlockSx(column.id, "head"),
          ...pinnedSx(column.id, "head"),
        },
      };
    },
    muiTableBodyCellProps: ({ column }) => ({ className: `ss-col-${column.id}` }),
    muiTableBodyRowProps: ({ row }) => {
      const offer = row.original as BrandedPriceRow | undefined;
      if (!offer?.resortId) return {};
      const open = () => useOpenOffer.getState().open(offerDetailKey(offer));
      return {
        onClick: open,
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          if ((event.target as HTMLElement).closest("a, button")) return;
          event.preventDefault();
          open();
        },
        tabIndex: 0,
        role: "button",
        "aria-label": t("table.rowAria", { name: offer.hotel ?? offer.resort, date: shortDate(offer.date) }),
      };
    },
    muiFilterTextFieldProps: { placeholder: t("table.filterPlaceholder") },
    muiTopToolbarProps: {
      sx: {
        bgcolor: `color-mix(in srgb, ${COLORS.frost} 70%, transparent)`,
        borderBottom: `1px solid ${COLORS.border}`,
      },
    },
    muiBottomToolbarProps: {
      sx: {
        bgcolor: `color-mix(in srgb, ${COLORS.frost} 70%, transparent)`,
        borderTop: `1px solid ${COLORS.border}`,
        minHeight: `${BOTTOM_BAR_MIN_PX}px`,
        "& > .MuiBox-root": { py: 0.25 },
        "& .MuiTablePagination-root": { minHeight: 0, px: 1, py: 0 },
      },
    },
    muiPaginationProps: { showFirstButton: true, showLastButton: true },
    renderBottomToolbarCustomActions: () => (
      <ToggleButtonGroup
        exclusive
        size="small"
        value={rowMode}
        onChange={(_, next: "scroll" | "pages" | null) => next && setRowMode(next)}
        sx={{
          ml: 1,
          "& .MuiToggleButton-root": {
            borderRadius: 999,
            px: 1.5,
            py: 0.25,
            fontSize: 12.5,
            textTransform: "none",
          },
        }}
      >
        <ToggleButton value="scroll">{t("table.endlessScroll")}</ToggleButton>
        <ToggleButton value="pages">{t("table.pages")}</ToggleButton>
      </ToggleButtonGroup>
    ),
    renderTopToolbarCustomActions: () => (
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexWrap: "wrap", gap: 1 }}>
        <FiltersToggle count={columnFilters.length} />
        <FilterTemplateBar
          templates={templates}
          activeId={activeTemplateId}
          columnFilters={columnFilters}
          sorting={sorting}
          onApply={applyTemplate}
          onSave={handleSave}
          onDelete={handleDelete}
          onClear={handleClear}
        />
        <TableSearch initial={searchText} onSearch={onSearch} />
        <TextField
          select
          size="small"
          label={t("table.travelling")}
          value={String(party)}
          onChange={(e) => setParty(e.target.value === "any" ? "any" : Number(e.target.value))}
          sx={{ width: 170 }}
        >
          <MenuItem value="any">{t("table.anySize", { count: count(matchingRows.length) })}</MenuItem>
          {[...partyCounts.keys()].sort((a, b) => a - b).map((n) => (
            <MenuItem key={n} value={String(n)}>
              {t("table.partyOption", { people: t("units.people", { count: n }), count: count(partyCounts.get(n) ?? 0) })}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
    ),
    renderEmptyRowsFallback: () => (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Typography color="text.secondary">
          {rows.length === 0 && matchingRows.length > 0
            ? t("table.noPartySize", { party: party === "any" ? 0 : party })
            : t("table.noMatches")}
        </Typography>
      </Box>
    ),
  });

  useEffect(() => {
    const paper = table.refs.tablePaperRef;
    const apply = (open: boolean) =>
      paper.current?.setAttribute(FILTER_ROW_ATTR, open ? "open" : "closed");
    apply(useFilterRow.getState().open);
    return useFilterRow.subscribe((state) => apply(state.open));
  }, [table]);

  return (
    <>
      <MaterialReactTable table={table} />
      <TableOfferPanel />
    </>
  );
};

const offerDetailKey = (row: BrandedPriceRow): string => {
  return [
    row.brandSlug,
    row.resortId,
    row.hotel ?? "",
    row.date,
    row.nights ?? "?",
    row.priceEur,
  ].join("|");
};
