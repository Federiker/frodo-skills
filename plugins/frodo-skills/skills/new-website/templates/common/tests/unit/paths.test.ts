import { describe, expect, it } from "vitest";

import { inLocale, localesOf, slugOf } from "../../src/lib/entries";
import { alternates, href, localeParam, localePaths } from "../../src/lib/paths";
import { DEFAULT_LOCALE, LOCALE_CODES, LOCALES } from "../../src/strings";

describe("addresses", () => {
  it("puts nothing before the default language's", () => {
    expect(href(DEFAULT_LOCALE, "/about/")).toBe("/about/");
    expect(localeParam(DEFAULT_LOCALE)).toBeUndefined();
  });

  it.each(LOCALE_CODES)("puts %s's part before its own", (locale) => {
    const { path } = LOCALES[locale];
    expect(href(locale, "/")).toBe(path === "" ? "/" : `/${path}/`);
  });

  it("makes a page per language", () => {
    expect(localePaths().map(({ props }) => props.locale)).toEqual(LOCALE_CODES);
  });

  it("lists a page's languages, the default one marked", () => {
    expect(alternates("/about/", [DEFAULT_LOCALE])).toEqual([
      { locale: DEFAULT_LOCALE, name: LOCALES[DEFAULT_LOCALE].name, href: "/about/", isDefault: true },
    ]);
  });
});

describe("a collection's entries", () => {
  const ids = [`${DEFAULT_LOCALE}/one`, `${DEFAULT_LOCALE}/deep/two`, "xx/one"];

  it("are told apart by language", () => {
    expect(inLocale(ids.map((id) => ({ id })), DEFAULT_LOCALE)).toHaveLength(2);
  });

  it("are named without their language", () => {
    expect(ids.map(slugOf)).toEqual(["one", "deep/two", "one"]);
  });

  it("are found in each language that has them", () => {
    expect(localesOf(ids, "one", LOCALE_CODES)).toEqual([DEFAULT_LOCALE]);
    expect(localesOf(ids, "three", LOCALE_CODES)).toEqual([]);
  });
});
