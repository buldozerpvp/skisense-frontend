import type { NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALE_BY_COUNTRY, isAppLocale, type AppLocale } from "@/i18n/config";

const GEO_HEADERS = ["x-vercel-ip-country", "cf-ipcountry", "cloudfront-viewer-country", "x-country-code"];
const GEO_PROVIDERS: ReadonlyArray<{ url: (ip: string) => string; read: (body: string) => unknown }> = [
  { url: (ip) => `https://api.country.is/${ip}`, read: (body) => (JSON.parse(body) as { country?: unknown }).country },
  { url: (ip) => (ip ? `https://ipapi.co/${ip}/country/` : "https://ipapi.co/country/"), read: (body) => body },
];
const GEO_TIMEOUT_MS = 900;
const GEO_CACHE_LIMIT = 5000;
const SELF_KEY = "self";

const countryCache = new Map<string, string | null>();

const asCountry = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
};

const headerCountry = (headers: Headers): string | null => {
  for (const name of GEO_HEADERS) {
    const code = asCountry(headers.get(name));
    if (code) return code;
  }
  return null;
};

const clientIp = (headers: Headers): string => {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "";
};

export const isPublicIp = (ip: string): boolean => {
  if (!ip) return false;
  const lower = ip.toLowerCase();
  if (lower.startsWith("::ffff:")) return isPublicIp(lower.slice(7));
  if (lower.includes(":")) {
    return !(lower === "::1" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80"));
  }
  const [a, b] = lower.split(".").map(Number);
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  if (a === 10 || a === 127 || a === 0) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  return !(a === 100 && b >= 64 && b <= 127);
};

const askProvider = async (provider: (typeof GEO_PROVIDERS)[number], ip: string): Promise<string | null> => {
  try {
    const response = await fetch(provider.url(ip), { signal: AbortSignal.timeout(GEO_TIMEOUT_MS), cache: "no-store" });
    return response.ok ? asCountry(provider.read(await response.text())) : null;
  } catch {
    return null;
  }
};

const lookupCountry = async (ip: string): Promise<string | null> => {
  const key = ip || SELF_KEY;
  if (countryCache.has(key)) return countryCache.get(key) ?? null;
  for (const provider of GEO_PROVIDERS) {
    const country = await askProvider(provider, ip);
    if (!country) continue;
    if (countryCache.size >= GEO_CACHE_LIMIT) countryCache.clear();
    countryCache.set(key, country);
    return country;
  }
  return null;
};

export const localeFromAcceptLanguage = (header: string | null): AppLocale | null => {
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, quality] = part.trim().split(";q=");
      return { base: tag.toLowerCase().split("-")[0], weight: quality ? Number(quality) : 1 };
    })
    .filter((entry) => entry.base && !Number.isNaN(entry.weight))
    .sort((a, b) => b.weight - a.weight);
  for (const { base } of ranked) {
    const candidate = base === "iw" ? "he" : base;
    if (isAppLocale(candidate)) return candidate;
  }
  return null;
};

export const localeForCountry = (country: string): AppLocale => {
  return LOCALE_BY_COUNTRY[country] ?? DEFAULT_LOCALE;
};

export const detectLocale = async (request: NextRequest): Promise<AppLocale> => {
  const { headers } = request;
  const ip = clientIp(headers);
  const country = headerCountry(headers) ?? (await lookupCountry(isPublicIp(ip) ? ip : ""));
  if (country) return localeForCountry(country);
  return localeFromAcceptLanguage(headers.get("accept-language")) ?? DEFAULT_LOCALE;
};
