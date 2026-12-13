import { bookingIdentity, findOfferByKey } from "@/features/offers/offer-detail/lib/offerTags";
import { DAY_MS, SAVED_OFFERS_STORAGE_KEY, SAVED_PRICE_TOLERANCE_EUR, SAVED_SORTS } from "@/features/offers/saved/constants";
import type { Offer } from "@/features/offers/lib/offerModel";

export interface SavedOffer {
  key: string;
  total: number;
  savedAt: number;
  hotel?: string;
  resort: string;
  brandName: string;
  departure: string;
  nights?: number;
  pax: number;
}

export type SavedOffers = Record<string, SavedOffer>;

export interface SavedEntry {
  id: string;
  saved: SavedOffer;
  offer: Offer | null;
  sinceSaved: number | null;
}

export const savedId = (offerKey: string): string => {
  return bookingIdentity(offerKey);
};

export const toSavedOffer = (offer: Offer): SavedOffer => {
  return {
    key: offer.key,
    total: offer.total,
    savedAt: Date.now(),
    hotel: offer.hotel,
    resort: offer.resort,
    brandName: offer.brandName,
    departure: offer.departure,
    nights: offer.nights,
    pax: offer.pax,
  };
};

export const savedEntries = (saved: SavedOffers, offers: Offer[]): SavedEntry[] => {
  return Object.entries(saved)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .map(([id, entry]) => {
      const offer = findOfferByKey(offers, entry.key);
      const difference = offer ? offer.total - entry.total : null;
      const sinceSaved = difference !== null && Math.abs(difference) >= SAVED_PRICE_TOLERANCE_EUR ? difference : null;
      return { id, saved: entry, offer, sinceSaved };
    });
};

const isSavedOffer = (value: unknown): value is SavedOffer => {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<SavedOffer>;
  return typeof entry.key === "string" && typeof entry.total === "number" && typeof entry.savedAt === "number";
};

export const loadSavedOffers = (): SavedOffers => {
  try {
    const raw = window.localStorage.getItem(SAVED_OFFERS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, value]) => isSavedOffer(value))) as SavedOffers;
  } catch {
    return {};
  }
};

export const storeSavedOffers = (saved: SavedOffers): void => {
  try {
    window.localStorage.setItem(SAVED_OFFERS_STORAGE_KEY, JSON.stringify(saved));
  } catch {
  }
};

export type SavedSort = (typeof SAVED_SORTS)[number];

export interface SavedSummary {
  watching: number;
  cheaper: number;
  dearer: number;
  net: number;
}

export const summariseSaved = (entries: SavedEntry[]): SavedSummary => {
  let cheaper = 0;
  let dearer = 0;
  let net = 0;
  for (const entry of entries) {
    if (entry.sinceSaved === null) continue;
    net += entry.sinceSaved;
    if (entry.sinceSaved < 0) cheaper += 1;
    else dearer += 1;
  }
  return { watching: entries.length, cheaper, dearer, net };
};

const departureOf = (entry: SavedEntry): string => entry.offer?.departure ?? entry.saved.departure;

export const sortSaved = (entries: SavedEntry[], sort: SavedSort): SavedEntry[] => {
  if (sort === "newest") return entries;
  const listed = entries.filter((entry) => entry.offer);
  const gone = entries.filter((entry) => !entry.offer);
  const ordered =
    sort === "drop"
      ? listed.slice().sort((a, b) => (a.sinceSaved ?? 0) - (b.sinceSaved ?? 0))
      : listed.slice().sort((a, b) => departureOf(a).localeCompare(departureOf(b)));
  return [...ordered, ...gone];
};

export const daysUntil = (iso: string, todayMs: number): number | null => {
  const at = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(at)) return null;
  return Math.round((at - todayMs) / DAY_MS);
};
