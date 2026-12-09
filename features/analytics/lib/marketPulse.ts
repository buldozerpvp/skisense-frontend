import { totalPrice } from "@/features/offers/lib/pricing";
import { toIsoDay } from "@/features/analytics/lib/deriveSeries";
import type { DayISO } from "@/features/analytics/lib/types";
import type { PriceRow, SourceOfferHistory } from "@/features/prices/lib/priceTypes";
import { PULSE_MIN_IDENTITY_OVERLAP, PULSE_MOVE_PCT } from "@/features/analytics/constants";

export interface PulseNight {
  day: DayISO;
  cheaper: number;
  dearer: number;
  matched: number;
  index: number;
}

export interface MarketPulse {
  baseDay: DayISO | null;
  nights: PulseNight[];
}

const EMPTY: MarketPulse = { baseDay: null, nights: [] };

const bookingKey = (source: string, row: PriceRow): string => {
  return [source, row.resortId, row.hotel ?? "", row.date, row.nights ?? "?"].join("|");
};

const pricesByDay = (history: SourceOfferHistory[]): Map<DayISO, Map<string, number>> => {
  const byDay = new Map<DayISO, Map<string, number>>();
  for (const source of history) {
    for (const snapshot of source.days) {
      if (snapshot.data.length === 0) continue;
      const day = toIsoDay(snapshot.day);
      let prices = byDay.get(day);
      if (!prices) {
        prices = new Map<string, number>();
        byDay.set(day, prices);
      }
      for (const row of snapshot.data) {
        const total = totalPrice(row);
        if (!(total > 0)) continue;
        const key = bookingKey(source.source, row);
        const current = prices.get(key);
        if (current === undefined || total < current) prices.set(key, total);
      }
    }
  }
  return byDay;
};

const computeMarketPulse = (history: SourceOfferHistory[]): MarketPulse => {
  const byDay = pricesByDay(history);
  const days = [...byDay.keys()].sort();
  const lastSeen = new Map<string, number>();
  const nights: PulseNight[] = [];
  let baseDay: DayISO | null = null;
  let previousDay: DayISO | null = null;
  let index = 100;

  for (const day of days) {
    const prices = byDay.get(day) as Map<string, number>;
    let matched = 0;
    let ratioSum = 0;
    let cheaper = 0;
    let dearer = 0;

    for (const [key, price] of prices) {
      const before = lastSeen.get(key);
      lastSeen.set(key, price);
      if (before === undefined) continue;
      matched += 1;
      ratioSum += price / before;
      const movePct = ((price - before) / before) * 100;
      if (movePct <= -PULSE_MOVE_PCT) cheaper += 1;
      if (movePct >= PULSE_MOVE_PCT) dearer += 1;
    }

    const recognisable = prices.size > 0 && matched / prices.size >= PULSE_MIN_IDENTITY_OVERLAP;
    if (recognisable) {
      if (baseDay === null) baseDay = previousDay;
      index *= ratioSum / matched;
      nights.push({ day, cheaper, dearer, matched, index });
    }
    previousDay = day;
  }

  return { baseDay, nights };
};

const PULSE_BY_HISTORY = new WeakMap<SourceOfferHistory[], MarketPulse>();

export const buildMarketPulse = (history: SourceOfferHistory[] | undefined): MarketPulse => {
  if (!history || history.length === 0) return EMPTY;
  const cached = PULSE_BY_HISTORY.get(history);
  if (cached) return cached;
  const built = computeMarketPulse(history);
  PULSE_BY_HISTORY.set(history, built);
  return built;
};
