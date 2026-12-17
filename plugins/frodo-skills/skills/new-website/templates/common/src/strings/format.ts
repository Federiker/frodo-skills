import type { Locale } from "./locales";

/** A date in a language, as "7 November 2026" (read in UTC). */
export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}
