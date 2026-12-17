import { existsSync, readdirSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import entries from "../../src/data/credits.json";
import { FONTS } from "../../src/fonts";

const assets = fileURLToPath(new URL("../../src/assets", import.meta.url));
const pictures = existsSync(assets)
  ? readdirSync(assets, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp|avif|gif|tiff?)$/i.test(extname(entry.name)))
      .map((entry) => relative(assets, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
  : [];
const credits = entries as { file: string; author: string; licence?: string; licenceUrl?: string; source?: string }[];

describe("the credits", () => {
  it("name every picture in src/assets, and no other", () => {
    expect(credits.map((entry) => entry.file).sort()).toEqual(pictures.sort());
  });

  it("give the terms of every picture that is not the owner's", () => {
    for (const entry of credits.filter(({ author }) => author !== "own")) {
      expect(entry.licence, entry.file).toBeTruthy();
      expect(entry.licenceUrl, entry.file).toMatch(/^https:/);
      expect(entry.source, entry.file).toMatch(/^https:/);
    }
  });

  it("give every font's licence, one that allows serving it", () => {
    for (const font of FONTS) expect(font.licence, font.family).toMatch(/^(OFL|Apache|UFL|MIT|BSD|CC0)/);
  });
});
