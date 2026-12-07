"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { loadOfferTags, storeOfferTags, tagId, type OfferTags } from "@/features/offers/offer-detail/lib/offerTags";
import { OFFER_TAG_MAX_LENGTH } from "@/features/offers/offer-detail/constants";

interface OfferTagsState {
  tags: OfferTags;
  loaded: boolean;
  load: () => void;
  assign: (label: string, key: string) => boolean;
  remove: (id: string) => void;
}

export const useOfferTags = create<OfferTagsState>((set, get) => ({
  tags: {},
  loaded: false,
  load: () => {
    if (get().loaded) return;
    set({ tags: loadOfferTags(), loaded: true });
  },
  assign: (label, key) => {
    const trimmed = label.trim().slice(0, OFFER_TAG_MAX_LENGTH);
    const id = tagId(trimmed);
    if (!id) return false;
    const tags = { ...get().tags, [id]: { label: trimmed, key } };
    storeOfferTags(tags);
    set({ tags });
    return true;
  },
  remove: (id) => {
    const tags = { ...get().tags };
    delete tags[id];
    storeOfferTags(tags);
    set({ tags });
  },
}));

export const useLoadOfferTags = (): void => {
  useEffect(() => {
    useOfferTags.getState().load();
  }, []);
};
