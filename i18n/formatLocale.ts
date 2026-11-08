import { DEFAULT_LOCALE, INTL_TAG, type AppLocale } from "@/i18n/config";

let active: AppLocale = DEFAULT_LOCALE;

export const setFormatLocale = (locale: AppLocale): void => {
  active = locale;
};

export const formatLocale = (): AppLocale => {
  return active;
};

export const intlTag = (): string => {
  return INTL_TAG[active];
};
