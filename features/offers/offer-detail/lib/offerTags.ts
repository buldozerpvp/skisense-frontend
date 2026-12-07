import { searchKey } from "@/features/offers/lib/offerSearch";
import { OFFER_LINK_PARAM, OFFER_TAGS_STORAGE_KEY } from "@/features/offers/offer-detail/constants";

export interface OfferTag {
  label: string;
  key: string;
}

export type OfferTags = Record<string, OfferTag>;

export const tagId = (text: string): string => {
  return searchKey(text);
};

export const bookingIdentity = (offerKey: string): string => {
  const cut = offerKey.lastIndexOf("|");
  return cut === -1 ? offerKey : offerKey.slice(0, cut);
};

export const findOfferByKey = <T extends { key: string; total: number }>(offers: T[], key: string): T | null => {
  const exact = offers.find((offer) => offer.key === key);
  if (exact) return exact;
  const identity = bookingIdentity(key);
  let best: T | null = null;
  for (const offer of offers) {
    if (bookingIdentity(offer.key) !== identity) continue;
    if (!best || offer.total < best.total) best = offer;
  }
  return best;
};

export const tagsForOffer = (tags: OfferTags, offerKey: string): [string, OfferTag][] => {
  const identity = bookingIdentity(offerKey);
  return Object.entries(tags)
    .filter(([, tag]) => bookingIdentity(tag.key) === identity)
    .sort(([, a], [, b]) => a.label.localeCompare(b.label));
};

export const loadOfferTags = (): OfferTags => {
  try {
    const raw = window.localStorage.getItem(OFFER_TAGS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as OfferTags) : {};
  } catch {
    return {};
  }
};

export const storeOfferTags = (tags: OfferTags): void => {
  try {
    window.localStorage.setItem(OFFER_TAGS_STORAGE_KEY, JSON.stringify(tags));
  } catch {
  }
};

export const offerShareUrl = (offerKey: string): string => {
  const url = new URL("/", window.location.origin);
  url.searchParams.set(OFFER_LINK_PARAM, offerKey);
  return url.toString();
};

export const takeOfferLinkParam = (): string | null => {
  const url = new URL(window.location.href);
  const key = url.searchParams.get(OFFER_LINK_PARAM);
  if (!key) return null;
  url.searchParams.delete(OFFER_LINK_PARAM);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  return key;
};
