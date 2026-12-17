import type { Locale } from "../strings";

// A content collection's entries are files under its language's folder: `en-GB/first-post`.

/** The entries written in a language. */
export function inLocale<Entry extends { id: string }>(entries: Entry[], locale: Locale): Entry[] {
  return entries.filter((entry) => entry.id.startsWith(`${locale}/`));
}

/** An entry's name without its language, the last part of its address. */
export function slugOf(id: string): string {
  return id.slice(id.indexOf("/") + 1);
}

/** The languages in which an entry of this name is written. */
export function localesOf(ids: string[], slug: string, locales: readonly Locale[]): Locale[] {
  return locales.filter((locale) => ids.includes(`${locale}/${slug}`));
}
