"use client";

import type { Offer } from "@/features/offers/lib/offerModel";
import { useOpenTaggedOffer } from "@/features/offers/offer-detail/hooks/useOpenTaggedOffer";
import { useOfferLink } from "@/features/offers/offer-detail/hooks/useOfferLink";
import { findOfferByKey } from "@/features/offers/offer-detail/lib/offerTags";

export const useOfferShortcuts = (
  query: string,
  offers: Offer[],
  onOpen: (offer: Offer) => void,
  { followLinks = true }: { followLinks?: boolean } = {}
): void => {
  const ready = offers.length > 0;
  const openByKey = (key: string) => {
    const offer = findOfferByKey(offers, key);
    if (offer) onOpen(offer);
  };
  useOpenTaggedOffer(query, ready, openByKey);
  useOfferLink(ready && followLinks, openByKey);
};
