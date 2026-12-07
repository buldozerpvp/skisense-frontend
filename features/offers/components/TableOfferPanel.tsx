"use client";

import { useEffect, useMemo } from "react";
import { useAllOffers, useLatestOffers } from "@/features/prices/hooks/usePrices";
import { buildOffers } from "@/features/offers/lib/offerModel";
import { useOpenOffer } from "@/features/offers/hooks/useOpenOffer";
import { useOffersBrowsing } from "@/features/offers/hooks/useOffersBrowsing";
import { OfferPanel } from "@/features/offers/offer-detail/components/OfferPanel";
import { usePreloadOfferPanel } from "@/features/offers/offer-detail/hooks/usePreloadOfferPanel";
import { useOpenTaggedOffer } from "@/features/offers/offer-detail/hooks/useOpenTaggedOffer";
import { useOfferLink } from "@/features/offers/offer-detail/hooks/useOfferLink";
import { findOfferByKey } from "@/features/offers/offer-detail/lib/offerTags";

export const TableOfferPanel = () => {
  const key = useOpenOffer((state) => state.key);
  const open = useOpenOffer((state) => state.open);
  const close = useOpenOffer((state) => state.close);
  const searchText = useOffersBrowsing((state) => state.searchText);
  const { data } = useLatestOffers();
  const history = useAllOffers();
  usePreloadOfferPanel();
  useOpenTaggedOffer(searchText, true, open);
  useOfferLink(true, open);

  useEffect(() => {
    if (!data || !history.data) return;
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 300));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => buildOffers(data, history.data));
    return () => cancel(handle);
  }, [data, history.data]);

  const offers = useMemo(() => (key ? buildOffers(data, history.data) : []), [key, data, history.data]);
  const offer = useMemo(() => (key ? findOfferByKey(offers, key) : null), [offers, key]);

  return (
    <OfferPanel
      offer={offer}
      siblings={offers}
      surface="drawer"
      onClose={close}
      onPick={(picked) => open(picked.key)}
    />
  );
};
