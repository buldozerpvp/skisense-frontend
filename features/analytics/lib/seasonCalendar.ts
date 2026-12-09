import { getBrand } from "@/features/brands/constants";
import type { Offer } from "@/features/offers/lib/offerModel";
import type { DayISO } from "@/features/analytics/lib/types";
import { CALENDAR_HIGH_QUANTILE, CALENDAR_LOW_QUANTILE, CALENDAR_RESORTS } from "@/features/analytics/constants";

export interface CalendarCell {
  week: DayISO;
  perNight: number;
  offer: Offer;
}

export interface CalendarRow {
  resortKey: string;
  resort: string;
  iso2: string;
  cells: Map<DayISO, CalendarCell>;
  best: CalendarCell;
  onSale: number;
}

export interface SeasonCalendar {
  weeks: DayISO[];
  rows: CalendarRow[];
  low: number;
  high: number;
  cheapest: { row: CalendarRow; cell: CalendarCell } | null;
}

const DAY_MS = 86_400_000;

export const mondayOf = (day: DayISO): DayISO => {
  const at = new Date(`${day}T00:00:00Z`);
  const weekday = (at.getUTCDay() + 6) % 7;
  return new Date(at.getTime() - weekday * DAY_MS).toISOString().slice(0, 10);
};

export const nightsOf = (offer: Offer): number | undefined => {
  return offer.nights ?? getBrand(offer.source)?.defaultNights;
};

export const isFlightPackage = (offer: Offer): boolean => offer.flights === "included";

const quantile = (sorted: number[], fraction: number): number => {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
};

const EMPTY: SeasonCalendar = { weeks: [], rows: [], low: 1, high: 2, cheapest: null };

export const buildSeasonCalendar = (offers: Offer[]): SeasonCalendar => {
  const byResort = new Map<string, Offer[]>();
  for (const offer of offers) {
    if (!isFlightPackage(offer) || !nightsOf(offer)) continue;
    const list = byResort.get(offer.resortKey);
    if (list) list.push(offer);
    else byResort.set(offer.resortKey, [offer]);
  }

  const rows: CalendarRow[] = [...byResort.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, CALENDAR_RESORTS)
    .map(([resortKey, list]) => {
      const cells = new Map<DayISO, CalendarCell>();
      for (const offer of list) {
        const week = mondayOf(offer.departure);
        const perNight = offer.perPerson / (nightsOf(offer) as number);
        const current = cells.get(week);
        if (!current || perNight < current.perNight) cells.set(week, { week, perNight, offer });
      }
      const best = [...cells.values()].reduce((a, b) => (b.perNight < a.perNight || (b.perNight === a.perNight && b.week < a.week) ? b : a));
      return { resortKey, resort: list[0].resort, iso2: list[0].iso2, cells, best, onSale: list.length };
    })
    .sort((a, b) => a.best.perNight - b.best.perNight);

  if (rows.length === 0) return EMPTY;

  const weeks = [...new Set(rows.flatMap((row) => [...row.cells.keys()]))].sort();
  const prices = rows.flatMap((row) => [...row.cells.values()].map((cell) => cell.perNight)).sort((a, b) => a - b);
  const low = quantile(prices, CALENDAR_LOW_QUANTILE);
  const high = Math.max(quantile(prices, CALENDAR_HIGH_QUANTILE), low * 1.01);

  return { weeks, rows, low, high, cheapest: { row: rows[0], cell: rows[0].best } };
};
