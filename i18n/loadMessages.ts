import type { AppLocale } from "@/i18n/config";
import { NAMESPACES } from "@/i18n/namespaces";
import { ENGLISH_MESSAGES, type AppMessages } from "@/i18n/englishMessages";

export const loadMessages = async (locale: AppLocale): Promise<AppMessages> => {
  if (locale === "en") return ENGLISH_MESSAGES;
  const entries = await Promise.all(
    NAMESPACES.map(async (namespace) => {
      const loaded = (await import(`@/messages/${locale}/${namespace}.json`)) as { default: unknown };
      return [namespace, loaded.default] as const;
    }),
  );
  return Object.fromEntries(entries) as AppMessages;
};
