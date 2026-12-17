import base from "./%%locale%%";

/** The site's text: the default language's areas and keys, which every other language follows key for key. */
export type Messages = { [Area in keyof typeof base]: { [Key in keyof (typeof base)[Area]]: string } };

interface Language {
  /** The language's own name, as the language switch shows it. */
  name: string;
  /** The first part of its addresses, as `it` in /it/about/; the default language has none. */
  path: string;
  messages: Messages;
}

const languages = {
  "%%locale%%": { name: "%%language%%", path: "", messages: base },
} satisfies Record<string, Language>;

export type Locale = keyof typeof languages;

/** Every language the site is written in, the default first. */
export const LOCALES: Record<Locale, Language> = languages;

export const DEFAULT_LOCALE: Locale = "%%locale%%";

export const LOCALE_CODES = Object.keys(languages) as Locale[];
