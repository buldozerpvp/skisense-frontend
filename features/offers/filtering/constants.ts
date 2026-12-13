import type { PropertyType } from "@/features/prices/lib/priceTypes";

export const FILTERABLE_PROPERTY_TYPES: PropertyType[] = ["hotel", "club", "apartment", "chalet"];
export const FILTERABLE_PARTY_SIZES = [1, 2, 3, 4, 5, 6];
export const OPTIONS_BEFORE_A_SEARCH_BOX_HELPS = 8;
export const DATE_FIELD_MIN_WIDTH_PX = 158;
export const SWIPE_CLOSE_FRACTION = 0.22;
export const SWIPE_CLOSE_VELOCITY = 0.4;
export const SWIPE_VELOCITY_WINDOW_MS = 90;
export const SWIPE_CLOSE_MIN_PX = 24;
export const SWIPE_SETTLE_MS = 220;
export const FILTER_PRESETS_STORAGE_KEY = "skisense.offers.filterPresets.v1";
export const FILTER_PRESET_NAME_MAX = 32;
