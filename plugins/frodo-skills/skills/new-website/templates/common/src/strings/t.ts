import { type Locale, LOCALES, type Messages } from "./locales";

/** A message's key: its area (the JSON file's name), a dot and its name in that file, as `common.menu`. */
export type MessageKey = {
  [Area in keyof Messages]: `${Area & string}.${keyof Messages[Area] & string}`;
}[keyof Messages];

/** The values for a message's `{name}` placeholders. */
type MessageParams = Record<string, string | number>;

type Translate = (key: MessageKey, params?: MessageParams) => string;

/**
 * The text of a message in a language, with each `{name}` replaced by its value. A placeholder without a value, or a
 * key the language lacks, throws: a page never shows a half-filled sentence.
 */
export function translator(locale: Locale): Translate {
  return (key, params = {}) => {
    const [area, name] = key.split(".") as [keyof Messages, string];
    const message = (LOCALES[locale].messages[area] as Record<string, string> | undefined)?.[name];
    if (message === undefined) throw new Error(`The site has no message "${key}" in ${locale}.`);
    return message.replace(/\{(\w+)\}/g, (_, placeholder: string) => {
      const value = params[placeholder];
      if (value === undefined) throw new Error(`The message "${key}" needs a value for {${placeholder}}.`);
      return String(value);
    });
  };
}
