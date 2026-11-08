import { intlTag } from "@/i18n/formatLocale";

const cached = <T>(build: (tag: string) => T): (() => T) => {
  const byTag = new Map<string, T>();
  return () => {
    const tag = intlTag();
    let formatter = byTag.get(tag);
    if (!formatter) {
      formatter = build(tag);
      byTag.set(tag, formatter);
    }
    return formatter;
  };
};

const eurFormat = cached(
  (tag) => new Intl.NumberFormat(tag, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }),
);
const countFormat = cached((tag) => new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }));
const dayMonthFormat = cached(
  (tag) => new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" }),
);
const monthYearFormat = cached(
  (tag) => new Intl.DateTimeFormat(tag, { month: "short", year: "2-digit", timeZone: "UTC" }),
);
const weekdayFormat = cached((tag) => new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" }));
const longDateFormat = cached(
  (tag) => new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
);
const regionNames = cached((tag) => new Intl.DisplayNames([tag], { type: "region" }));

export const ltr = (text: string): string => {
  return `\u2066${text}\u2069`;
};

export const eur = (value: number): string => {
  return eurFormat().format(value);
};

export const eurDelta = (value: number): string => {
  const sign = value < 0 ? "−" : "+";
  return ltr(`${sign}${eurFormat().format(Math.abs(value))}`);
};

export const count = (value: number): string => {
  return countFormat().format(value);
};

export const pct = (value: number, digits = 1): string => {
  const sign = value < 0 ? "−" : "+";
  return ltr(`${sign}${Math.abs(value).toFixed(digits)}%`);
};

export const trendGlyph = (value: number): string => {
  if (value < 0) return "▼";
  if (value > 0) return "▲";
  return "–";
};

export const bidi = (text: string): string => {
  return `⁨${text}⁩`;
};

export const offerLabel = (resort: string, departure: string): string => {
  return `${bidi(resort)} · ${shortDate(departure)}`;
};

export const truncateLabel = (text: string, max: number): string => {
  const bare = text.replace(/[⁨⁩]/g, "");
  if (bare.length <= max) return text;
  return bidi(`${bare.slice(0, max - 1)}…`);
};

const parseIso = (day: string): Date => {
  return new Date(`${day}T00:00:00Z`);
};

export const shortDate = (day: string): string => {
  return dayMonthFormat().format(parseIso(day));
};

export const monthLabel = (day: string): string => {
  return monthYearFormat().format(parseIso(day));
};

export const weekdayShort = (day: string): string => {
  return weekdayFormat().format(parseIso(day));
};

export const longDate = (date: Date): string => {
  return longDateFormat().format(date);
};

export const countryName = (code: string): string => {
  try {
    return regionNames().of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

export const monthKey = (day: string): string => {
  return day.slice(0, 7);
};

export const dateValue = (day: string): number => {
  return parseIso(day).getTime();
};
