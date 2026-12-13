import { DEFAULT_FILTERS } from "@/features/offers/constants";
import type { OfferFilters } from "@/features/offers/lib/offerModel";
import { FILTER_PRESETS_STORAGE_KEY, FILTER_PRESET_NAME_MAX } from "@/features/offers/filtering/constants";

export type PresetFilters = Omit<OfferFilters, "query">;

export interface FilterPreset {
  id: string;
  name: string;
  filters: PresetFilters;
}

export const presetFilters = (filters: OfferFilters): PresetFilters => {
  const rest: Partial<OfferFilters> = { ...filters };
  delete rest.query;
  return rest as PresetFilters;
};

const withDefaults = (patch: Partial<PresetFilters>): PresetFilters => ({ ...presetFilters(DEFAULT_FILTERS), ...patch });

const canonical = (filters: PresetFilters): string =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(filters)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => [key, Array.isArray(value) ? [...value].map(String).sort() : value])
    )
  );

export const presetMatches = (preset: FilterPreset, filters: OfferFilters): boolean =>
  canonical(preset.filters) === canonical(presetFilters(filters));

export const cleanPresetName = (name: string): string => name.trim().replace(/\s+/g, " ").slice(0, FILTER_PRESET_NAME_MAX);

export const presetId = (name: string): string => `saved:${cleanPresetName(name).toLocaleLowerCase()}`;

export const loadFilterPresets = (): FilterPreset[] => {
  try {
    const raw = window.localStorage.getItem(FILTER_PRESETS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as FilterPreset[]) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((preset) => preset && typeof preset.name === "string" && preset.filters)
      .map((preset) => ({ ...preset, filters: withDefaults(preset.filters) }));
  } catch {
    return [];
  }
};

export const storeFilterPresets = (presets: FilterPreset[]): void => {
  try {
    window.localStorage.setItem(FILTER_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch {
  }
};
