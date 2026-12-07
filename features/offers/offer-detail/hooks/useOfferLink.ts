"use client";

import { useEffect, useEffectEvent } from "react";
import { takeOfferLinkParam } from "@/features/offers/offer-detail/lib/offerTags";

export const useOfferLink = (ready: boolean, onOpen: (offerKey: string) => void): void => {
  const open = useEffectEvent((offerKey: string) => onOpen(offerKey));

  useEffect(() => {
    if (!ready) return;
    const key = takeOfferLinkParam();
    if (key) open(key);
  }, [ready]);
};
