import type { Offer } from "@/features/offers/lib/offerModel";
import { isFlightPackage, nightsOf } from "@/features/analytics/lib/seasonCalendar";
import {
  BUDGET_DEFAULT_QUANTILE,
  BUDGET_MAX_QUANTILE,
  BUDGET_PARTY,
  BUDGET_ROWS,
  BUDGET_SHORT_MAX_NIGHTS,
  BUDGET_STEP_EUR,
} from "@/features/analytics/constants";

export type StayLength = "any" | "short" | "week";

export const STAY_LENGTHS: StayLength[] = ["any", "short", "week"];

export interface BudgetRange {
  min: number;
  max: number;
  initial: number;
}

export interface BudgetResort {
  resortKey: string;
  resort: string;
  iso2: string;
  count: number;
  cheapest: Offer;
}

export interface BudgetAnswer {
  rows: BudgetResort[];
  offers: number;
  resorts: number;
}

const floorTo = (value: number, step: number): number => Math.floor(value / step) * step;
const ceilTo = (value: number, step: number): number => Math.ceil(value / step) * step;

const fitsStay = (offer: Offer, stay: StayLength): boolean => {
  if (stay === "any") return true;
  const nights = nightsOf(offer) ?? 0;
  return stay === "short" ? nights <= BUDGET_SHORT_MAX_NIGHTS : nights > BUDGET_SHORT_MAX_NIGHTS;
};

export const budgetOffers = (offers: Offer[]): Offer[] => {
  return offers.filter((offer) => isFlightPackage(offer) && offer.pax === BUDGET_PARTY && offer.total > 0);
};

export const budgetRange = (offers: Offer[]): BudgetRange | null => {
  if (offers.length === 0) return null;
  const totals = offers.map((offer) => offer.total).sort((a, b) => a - b);
  const at = (fraction: number) => totals[Math.floor((totals.length - 1) * fraction)];
  const min = floorTo(totals[0], BUDGET_STEP_EUR);
  const max = Math.max(ceilTo(at(BUDGET_MAX_QUANTILE), BUDGET_STEP_EUR), min + BUDGET_STEP_EUR);
  const initial = Math.min(max, Math.max(min, ceilTo(at(BUDGET_DEFAULT_QUANTILE), BUDGET_STEP_EUR)));
  return { min, max, initial };
};

export const answerBudget = (offers: Offer[], budget: number, stay: StayLength): BudgetAnswer => {
  const byResort = new Map<string, BudgetResort>();
  let matching = 0;
  for (const offer of offers) {
    if (offer.total > budget || !fitsStay(offer, stay)) continue;
    matching += 1;
    const entry = byResort.get(offer.resortKey);
    if (!entry) {
      byResort.set(offer.resortKey, {
        resortKey: offer.resortKey,
        resort: offer.resort,
        iso2: offer.iso2,
        count: 1,
        cheapest: offer,
      });
    } else {
      entry.count += 1;
      if (offer.total < entry.cheapest.total) entry.cheapest = offer;
    }
  }

  const ranked = [...byResort.values()].sort(
    (a, b) => b.count - a.count || a.cheapest.total - b.cheapest.total
  );
  return { rows: ranked.slice(0, BUDGET_ROWS), offers: matching, resorts: ranked.length };
};
