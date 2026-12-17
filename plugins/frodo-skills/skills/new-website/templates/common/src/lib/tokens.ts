/** A colour token's value in each scheme, as src/styles/tokens.css gives it with light-dark(). */
export interface TokenColours {
  light: string;
  dark: string;
}

export type Scheme = keyof TokenColours;

/** The colours in tokens.css, by name without the dashes (`background`). */
export function readTokens(css: string): Record<string, TokenColours> {
  const found = css.matchAll(/--([\w-]+):\s*light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)/gi);
  return Object.fromEntries([...found].map(([, name, light, dark]) => [name, { light, dark }]));
}

/** The schemes the site has: both, or the one its `color-scheme` fixes. */
export function readSchemes(css: string): Scheme[] {
  const value = /:root\s*\{[^}]*?color-scheme:\s*([^;]+);/.exec(css)?.[1]?.trim() ?? "";
  const schemes = value.split(/\s+/).filter((scheme): scheme is Scheme => scheme === "light" || scheme === "dark");
  if (schemes.length === 0) throw new Error("tokens.css gives no color-scheme.");
  return schemes;
}

/** One colour, which must be there. */
export function colour(tokens: Record<string, TokenColours>, name: string, scheme: Scheme): string {
  const found = tokens[name];
  if (!found) throw new Error(`tokens.css has no --${name}.`);
  return found[scheme];
}
