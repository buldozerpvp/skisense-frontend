export const LOCALES = ["en", "he", "ru", "fr", "es", "pt", "ca"] as const;

export type AppLocale = (typeof LOCALES)[number];

export type TextDirection = "ltr" | "rtl";

export const DEFAULT_LOCALE: AppLocale = "en";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export const LOCALE_HEADER = "x-skisense-locale";

export const LOCALE_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

export const LOCALE_NAMES: Record<AppLocale, string> = {
  en: "English",
  he: "עברית",
  ru: "Русский",
  fr: "Français",
  es: "Español",
  pt: "Português",
  ca: "Català",
};

export const LOCALE_SHORT: Record<AppLocale, string> = {
  en: "EN",
  he: "עב",
  ru: "RU",
  fr: "FR",
  es: "ES",
  pt: "PT",
  ca: "CA",
};

export const INTL_TAG: Record<AppLocale, string> = {
  en: "en-GB",
  he: "he-IL",
  ru: "ru-RU",
  fr: "fr-FR",
  es: "es-ES",
  pt: "pt-PT",
  ca: "ca-ES",
};

export const LOCALE_BY_COUNTRY: Readonly<Record<string, AppLocale>> = {
  IL: "he",
  RU: "ru",
  BY: "ru",
  KZ: "ru",
  KG: "ru",
  FR: "fr",
  MC: "fr",
  LU: "fr",
  AD: "ca",
  ES: "es",
  MX: "es",
  AR: "es",
  CO: "es",
  CL: "es",
  PE: "es",
  VE: "es",
  EC: "es",
  GT: "es",
  CU: "es",
  BO: "es",
  DO: "es",
  HN: "es",
  PY: "es",
  SV: "es",
  NI: "es",
  CR: "es",
  PA: "es",
  UY: "es",
  PR: "es",
  PT: "pt",
  BR: "pt",
  AO: "pt",
  MZ: "pt",
  CV: "pt",
};

const RTL_LOCALES: ReadonlySet<AppLocale> = new Set<AppLocale>(["he"]);

export const isAppLocale = (value: unknown): value is AppLocale => {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
};

export const localeDirection = (locale: AppLocale): TextDirection => {
  return RTL_LOCALES.has(locale) ? "rtl" : "ltr";
};
