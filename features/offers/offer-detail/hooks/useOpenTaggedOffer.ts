"use client";

import { useEffect, useEffectEvent } from "react";
import { tagId } from "@/features/offers/offer-detail/lib/offerTags";
import { useLoadOfferTags, useOfferTags } from "@/features/offers/offer-detail/hooks/useOfferTags";
import { TAG_OPEN_SETTLE_MS } from "@/features/offers/offer-detail/constants";

export const useOpenTaggedOffer = (query: string, ready: boolean, onOpen: (offerKey: string) => void): void => {
  useLoadOfferTags();
  const tag = useOfferTags((state) => state.tags[tagId(query)]);
  const open = useEffectEvent((offerKey: string) => onOpen(offerKey));
  const target = tag?.key;

  useEffect(() => {
    if (!target || !ready) return;
    const timer = window.setTimeout(() => open(target), TAG_OPEN_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [target, ready, query]);
};
