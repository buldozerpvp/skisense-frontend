"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { loadSavedOffers, savedId, storeSavedOffers, toSavedOffer, type SavedOffers } from "@/features/offers/saved/lib/savedOffers";
import type { Offer } from "@/features/offers/lib/offerModel";

interface SavedOffersState {
  saved: SavedOffers;
  loaded: boolean;
  load: () => void;
  toggle: (offer: Offer) => void;
  remove: (id: string) => void;
}

export const useSavedOffers = create<SavedOffersState>((set, get) => ({
  saved: {},
  loaded: false,
  load: () => {
    if (get().loaded) return;
    set({ saved: loadSavedOffers(), loaded: true });
  },
  toggle: (offer) => {
    get().load();
    const id = savedId(offer.key);
    const saved = { ...get().saved };
    if (saved[id]) delete saved[id];
    else saved[id] = toSavedOffer(offer);
    storeSavedOffers(saved);
    set({ saved });
  },
  remove: (id) => {
    get().load();
    const saved = { ...get().saved };
    delete saved[id];
    storeSavedOffers(saved);
    set({ saved });
  },
}));

export const useLoadSavedOffers = (): void => {
  useEffect(() => {
    useSavedOffers.getState().load();
  }, []);
};

export const useIsSaved = (offerKey: string): boolean => {
  return useSavedOffers((state) => savedId(offerKey) in state.saved);
};

export const useSavedCount = (): number => {
  useLoadSavedOffers();
  return useSavedOffers((state) => Object.keys(state.saved).length);
};
