import type { AppLocale } from "@/i18n/config";
import type { AppMessages } from "@/i18n/englishMessages";

declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: AppMessages;
  }
}
