export const locales = ["es", "en", "pt"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "es";

export const localeCookieName = "vortex_lang";

export const localeMeta: Record<Locale, { short: string; name: string; htmlLang: string; ogLocale: string }> = {
  es: { short: "ES", name: "Español", htmlLang: "es", ogLocale: "es_ES" },
  en: { short: "EN", name: "English", htmlLang: "en", ogLocale: "en_US" },
  pt: { short: "PT", name: "Português", htmlLang: "pt-BR", ogLocale: "pt_BR" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
