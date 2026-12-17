import { DEFAULT_LOCALE, type Locale, LOCALE_CODES, LOCALES } from "../strings";

/** A page's address in a language: its path with the language's part in front, as /it/about/. */
export function href(locale: Locale, path: string): string {
  const prefix = LOCALES[locale].path;
  return prefix === "" ? path : `/${prefix}${path}`;
}

/** One page per language, for `getStaticPaths` of the pages under `src/pages/[...locale]/`. */
export function localePaths() {
  return LOCALE_CODES.map((locale) => ({ params: { locale: localeParam(locale) }, props: { locale } }));
}

/** The `[...locale]` part of a language's addresses: nothing for the default one. */
export function localeParam(locale: Locale): string | undefined {
  return LOCALES[locale].path || undefined;
}

/** A page in each of the languages it has, for the language switch and `hreflang`. */
export function alternates(path: string, locales: readonly Locale[] = LOCALE_CODES) {
  return locales.map((locale) => ({
    locale,
    name: LOCALES[locale].name,
    href: href(locale, path),
    isDefault: locale === DEFAULT_LOCALE,
  }));
}
