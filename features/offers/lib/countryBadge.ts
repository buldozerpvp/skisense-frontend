import { countryName } from "@/shared/format/formatters";
import { intlTag } from "@/i18n/formatLocale";

export interface CountryBadge {
  flag: string;
  code: string;
  iso2: string;
  english: string;
  name: string;
}

type KnownCountry = Omit<CountryBadge, "name">;

const COUNTRIES: Record<string, KnownCountry> = {};

const register = (names: string[], country: KnownCountry) => {
  for (const name of names) COUNTRIES[name.trim().toLowerCase()] = country;
};

register(["צרפת", "France"], { flag: "🇫🇷", code: "FRA", iso2: "FR", english: "France" });
register(["אוסטריה", "Austria"], { flag: "🇦🇹", code: "AUT", iso2: "AT", english: "Austria" });
register(["איטליה", "Italy"], { flag: "🇮🇹", code: "ITA", iso2: "IT", english: "Italy" });
register(["שוויץ", "שווייץ", "Switzerland"], { flag: "🇨🇭", code: "CHE", iso2: "CH", english: "Switzerland" });
register(["בולגריה", "Bulgaria"], { flag: "🇧🇬", code: "BGR", iso2: "BG", english: "Bulgaria" });
register(["אנדורה", "Andorra"], { flag: "🇦🇩", code: "AND", iso2: "AD", english: "Andorra" });
register(["גאורגיה", "גיאורגיה", "Georgia"], { flag: "🇬🇪", code: "GEO", iso2: "GE", english: "Georgia" });
register(["מקדוניה", "צפון מקדוניה", "North Macedonia"], {
  flag: "🇲🇰",
  code: "MKD",
  iso2: "MK",
  english: "North Macedonia",
});
register(["קנדה", "Canada"], { flag: "🇨🇦", code: "CAN", iso2: "CA", english: "Canada" });

const RESOLVED = new Map<string, CountryBadge>();

export const countryBadge = (country: string | undefined): CountryBadge => {
  const key = (country ?? "").trim().toLowerCase();
  const known = COUNTRIES[key];
  if (known) {
    const cacheKey = `${intlTag()}|${known.iso2}`;
    let badge = RESOLVED.get(cacheKey);
    if (!badge) {
      badge = { ...known, name: countryName(known.iso2) };
      RESOLVED.set(cacheKey, badge);
    }
    return badge;
  }
  const raw = (country ?? "").trim();
  if (!raw) return { flag: "", code: "—", iso2: "", english: "", name: "—" };
  return { flag: "", code: raw.slice(0, 3).toUpperCase(), iso2: "", english: raw, name: raw };
};
