import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_HEADER, isAppLocale } from "@/i18n/config";
import { loadMessages } from "@/i18n/loadMessages";

export default getRequestConfig(async () => {
  const [jar, incoming] = await Promise.all([cookies(), headers()]);
  const candidate = jar.get(LOCALE_COOKIE)?.value ?? incoming.get(LOCALE_HEADER);
  const locale = isAppLocale(candidate) ? candidate : DEFAULT_LOCALE;
  return { locale, timeZone: "UTC", messages: await loadMessages(locale) };
});
