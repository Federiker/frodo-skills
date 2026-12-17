import { describe, expect, it } from "vitest";

import { DEFAULT_LOCALE, formatDate, LOCALE_CODES, LOCALES, translator } from "../../src/strings";

type Tree = Record<string, Record<string, string>>;
const base = LOCALES[DEFAULT_LOCALE].messages as unknown as Tree;
const keys = (tree: Tree) => Object.entries(tree).flatMap(([area, texts]) => Object.keys(texts).map((key) => `${area}.${key}`));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();

describe.each(LOCALE_CODES)("the text in %s", (locale) => {
  const messages = LOCALES[locale].messages as unknown as Tree;

  it("has the default language's keys", () => {
    expect(keys(messages).sort()).toEqual(keys(base).sort());
  });

  it("has the default language's placeholders", () => {
    for (const [area, texts] of Object.entries(messages))
      for (const [key, text] of Object.entries(texts))
        expect(placeholders(text), `${area}.${key}`).toEqual(placeholders(base[area]?.[key] ?? ""));
  });

  it("has typographic apostrophes and quotation marks", () => {
    for (const [area, texts] of Object.entries(messages))
      for (const [key, text] of Object.entries(texts)) expect(text, `${area}.${key}`).not.toMatch(/['"]/);
  });
});

describe("translator", () => {
  const t = translator(DEFAULT_LOCALE);

  it("fills a placeholder", () => {
    expect(t("common.copyright", { year: 2000 })).toContain("2000");
  });

  it("refuses a placeholder without a value", () => {
    expect(() => t("common.copyright")).toThrow("{year}");
  });

  it("refuses a message the language lacks", () => {
    expect(() => t("common.nothing" as "common.menu")).toThrow("common.nothing");
  });
});

describe("formatDate", () => {
  it("writes the year", () => {
    expect(formatDate(new Date("2001-02-03"), DEFAULT_LOCALE)).toContain("2001");
  });
});
