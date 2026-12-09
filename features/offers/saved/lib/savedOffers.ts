import { bookingIdentity, findOfferByKey } from "@/features/offers/offer-detail/lib/offerTags";
import { SAVED_OFFERS_STORAGE_KEY, SAVED_PRICE_TOLERANCE_EUR } from "@/features/offers/saved/constants";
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
