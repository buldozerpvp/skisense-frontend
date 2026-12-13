"use client";

import { useEffect } from "react";
import { create } from "zustand";
import type { OfferFilters } from "@/features/offers/lib/offerModel";
import {
  cleanPresetName,
  loadFilterPresets,
  presetFilters,
  presetId,
  storeFilterPresets,
  type FilterPreset,
} from "@/features/offers/filtering/lib/filterPresets";

interface FilterPresetsState {
  presets: FilterPreset[];
  loaded: boolean;
  load: () => void;
  save: (name: string, filters: OfferFilters) => FilterPreset | null;
  remove: (id: string) => void;
}

export const useFilterPresets = create<FilterPresetsState>((set, get) => ({
  presets: [],
  loaded: false,
  load: () => {
    if (get().loaded) return;
    set({ presets: loadFilterPresets(), loaded: true });
  },
  save: (name, filters) => {
    get().load();
    const clean = cleanPresetName(name);
    if (!clean) return null;
    const preset: FilterPreset = { id: presetId(clean), name: clean, filters: presetFilters(filters) };
    const presets = [preset, ...get().presets.filter((existing) => existing.id !== preset.id)];
    storeFilterPresets(presets);
    set({ presets });
    return preset;
  },
  remove: (id) => {
    get().load();
    const presets = get().presets.filter((preset) => preset.id !== id);
    storeFilterPresets(presets);
    set({ presets });
  },
}));

export const useLoadFilterPresets = (): void => {
  useEffect(() => {
    useFilterPresets.getState().load();
  }, []);
};
