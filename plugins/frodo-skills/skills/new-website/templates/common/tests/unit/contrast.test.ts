import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { colour, readSchemes, readTokens } from "../../src/lib/tokens";

// The colours in src/styles/tokens.css, as WCAG measures them: text at AA or better on every ground it is set on.
const css = readFileSync(new URL("../../src/styles/tokens.css", import.meta.url), "utf8");
const tokens = readTokens(css);

const grounds = ["background", "glow", "surface", "surface-raised"];
const pairs: [string, string, number][] = [
  ...grounds.flatMap((ground): [string, string, number][] => [
    ["text", ground, 7],
    ["muted", ground, 4.5],
    ["accent", ground, 4.5],
    // For marks and large text only.
    ["second", ground, 3],
    ["focus", ground, 3],
  ]),
  ["text", "accent-soft", 7],
  ["button-text", "button", 4.5],
  ["button-text", "button-hover", 4.5],
  ["band-text", "band", 7],
  ["band-muted", "band", 4.5],
  ["band-accent", "band", 4.5],
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe.each(readSchemes(css))("the %s colours", (scheme) => {
  it.each(pairs)("%s reads on %s", (text, ground, minimum) => {
    expect(contrast(colour(tokens, text, scheme), colour(tokens, ground, scheme))).toBeGreaterThanOrEqual(minimum);
  });
});

describe("tokens.css", () => {
  it("is refused without a colour scheme or a colour", () => {
    expect(() => readSchemes(":root { --a: #000000; }")).toThrow("color-scheme");
    expect(() => colour(tokens, "nothing", "light")).toThrow("--nothing");
  });
});
