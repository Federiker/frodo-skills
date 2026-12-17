// Makes a site's colour tokens, light and dark, from a few chosen colours, every pair that carries text at WCAG AA
// or better:
//
//   bun palette.ts <palette.json>            # prints tokens.css
//   bun palette.ts <palette.json> --table    # prints each colour and the contrasts that matter
//
// Hue and chroma are the owner's; lightness is moved, in OKLCH, only as far as legibility needs. A colour under
// `light` or `dark` is used exactly as given (a brand's own), and a pair it breaks is reported, never hidden.
import { readFileSync } from "node:fs";

type Scheme = Partial<Record<Token, string>>;

export interface PaletteInput {
  /** The main colour: links, buttons, marks. */
  accent: string;
  /** A second colour for details; by default the accent's neighbour on the wheel. */
  second?: string;
  /** The greys' hue in degrees (0 red, 70 ochre, 150 green, 250 blue); by default the accent's. */
  neutralHue?: number;
  /** How coloured the greys are, 0 (pure grey) to 0.04 (clearly tinted); 0.012 by default. */
  neutralChroma?: number;
  /** How dark the dark theme's paper is, 0.12 (near black) to 0.3; 0.2 by default. */
  darkness?: number;
  /** How light the light theme's paper is, 0.9 to 1; 0.975 by default. */
  lightness?: number;
  /** Which schemes the site has. */
  mode?: "both" | "light" | "dark";
  /** Colours taken exactly as given. */
  light?: Scheme;
  dark?: Scheme;
}

const TOKENS = [
  "background",
  "glow",
  "surface",
  "surface-raised",
  "text",
  "muted",
  "accent",
  "accent-soft",
  "second",
  "line",
  "button",
  "button-text",
  "button-hover",
  "focus",
  "band",
  "band-text",
  "band-muted",
  "band-accent",
] as const;
type Token = (typeof TOKENS)[number];
type Palette = Record<Token, string>;

/** Text on its ground, and the contrast it needs. The generated site's tests check the same list. */
const PAIRS: [Token, Token, number][] = [
  ...(["background", "glow", "surface", "surface-raised"] as Token[]).flatMap((ground): [Token, Token, number][] => [
    ["text", ground, 7],
    ["muted", ground, 4.5],
    ["accent", ground, 4.5],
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

/** A little over each minimum, so rounding to hex never falls under it. */
const MARGIN = 0.1;

interface Lch {
  l: number;
  c: number;
  h: number;
}

export function makePalette(input: PaletteInput): { light: Palette; dark: Palette } {
  const accent = toLch(input.accent);
  const second = input.second ? toLch(input.second) : { ...accent, h: (accent.h + 40) % 360 };
  const hue = input.neutralHue ?? accent.h;
  const chroma = input.neutralChroma ?? 0.012;
  const grey = (l: number, strength = 1) => toHex({ l, c: chroma * strength, h: hue });
  const paper = Math.min(1, Math.max(0.9, input.lightness ?? 0.975));
  const night = Math.min(0.3, Math.max(0.12, input.darkness ?? 0.2));

  const light = finish("light", {
    background: grey(paper),
    glow: toHex({ l: paper - 0.035, c: Math.min(accent.c * 0.22, 0.035), h: accent.h }),
    surface: grey(Math.min(1, paper + 0.02), 0.5),
    "surface-raised": grey(paper - 0.025, 1.2),
    text: grey(0.26, 1.6),
    muted: grey(0.48, 1.8),
    line: grey(paper - 0.1, 1.4),
    "accent-soft": toHex({ l: paper - 0.06, c: Math.min(accent.c * 0.4, 0.06), h: accent.h }),
    band: toHex({ l: 0.31, c: Math.min(accent.c * 0.6, 0.07), h: accent.h }),
  });
  const dark = finish("dark", {
    background: grey(night),
    glow: toHex({ l: night + 0.07, c: Math.min(accent.c * 0.3, 0.04), h: accent.h }),
    surface: grey(night + 0.035),
    "surface-raised": grey(night + 0.07, 1.1),
    text: grey(0.95, 0.8),
    muted: grey(0.79, 1.4),
    line: grey(night + 0.15, 1.3),
    "accent-soft": toHex({ l: night + 0.11, c: Math.min(accent.c * 0.5, 0.06), h: accent.h }),
    band: toHex({ l: night + 0.09, c: Math.min(accent.c * 0.5, 0.06), h: accent.h }),
  });
  return { light, dark };

  function finish(scheme: "light" | "dark", base: Partial<Palette>): Palette {
    const given = input[scheme] ?? {};
    const palette = { ...base, ...given } as Palette;
    const towards = scheme === "light" ? -1 : 1;
    const grounds = [palette.background, palette.glow, palette.surface, palette["surface-raised"]];
    palette.text = given.text ?? legible(toLch(palette.text), [...grounds, palette["accent-soft"]], 7, towards);
    palette.muted = given.muted ?? legible(toLch(palette.muted), grounds, 4.5, towards);
    const start = scheme === "light" ? accent : { ...accent, l: Math.max(accent.l, 0.74) };
    palette.accent = given.accent ?? legible(start, grounds, 4.5, towards);
    palette.second =
      given.second ?? legible(scheme === "light" ? second : { ...second, l: Math.max(second.l, 0.74) }, grounds, 3, towards);
    palette.focus = given.focus ?? palette.text;
    palette.button = given.button ?? palette.accent;
    const button = toLch(palette.button);
    palette["button-hover"] =
      given["button-hover"] ?? toHex({ ...button, l: Math.min(0.96, Math.max(0.12, button.l + towards * 0.06)) });
    palette["button-text"] = given["button-text"] ?? bestOn([palette.button, palette["button-hover"]]);
    palette["band-text"] = given["band-text"] ?? legible({ l: 0.96, c: chroma * 0.8, h: hue }, [palette.band], 7, 1);
    palette["band-muted"] = given["band-muted"] ?? legible({ l: 0.82, c: chroma * 1.4, h: hue }, [palette.band], 4.5, 1);
    palette["band-accent"] =
      given["band-accent"] ?? legible({ ...accent, l: Math.max(accent.l, 0.78) }, [palette.band], 4.5, 1);
    return palette;
  }

  /** Near-white or near-black, tinted as the greys are, whichever reads better on every ground. */
  function bestOn(grounds: string[]): string {
    const options = [toHex({ l: 0.99, c: chroma * 0.3, h: hue }), toHex({ l: 0.19, c: chroma * 1.5, h: hue })];
    const worst = (colour: string) => Math.min(...grounds.map((ground) => contrast(colour, ground)));
    return options.sort((a, b) => worst(b) - worst(a))[0] as string;
  }
}

/** Every pair below its minimum, as "light: accent on glow is 4.1, needs 4.5". */
export function problems(palettes: { light: Palette; dark: Palette }, mode: PaletteInput["mode"] = "both"): string[] {
  const schemes = mode === "both" ? (["light", "dark"] as const) : ([mode ?? "light"] as const);
  return schemes.flatMap((scheme) =>
    PAIRS.flatMap(([text, ground, minimum]) => {
      const ratio = contrast(palettes[scheme][text], palettes[scheme][ground]);
      return ratio < minimum ? [`${scheme}: ${text} on ${ground} is ${ratio.toFixed(2)}, needs ${minimum}`] : [];
    }),
  );
}

export function tokensCss(input: PaletteInput): string {
  const palettes = makePalette(input);
  const mode = input.mode ?? "both";
  for (const problem of problems(palettes, mode)) console.warn(`Contrast: ${problem}`);
  const lines = TOKENS.map((token) => `  --${token}: light-dark(${palettes.light[token]}, ${palettes.dark[token]});`);
  const scheme = mode === "both" ? "light dark" : mode;
  const switches =
    mode === "both"
      ? ['\n/* A choice made with the theme switch, if the site has one. */\n:root[data-theme="light"] {\n  color-scheme: light;\n}\n:root[data-theme="dark"] {\n  color-scheme: dark;\n}\n']
      : [];
  return [
    "/*\n * The colours: light first, dark second (light-dark()). Text pairs are at WCAG AA or better, which",
    " * tests/unit/contrast.test.ts checks; src/lib/tokens.ts reads this file for the browser's own colours and the\n * social card.\n */",
    `:root {\n  color-scheme: ${scheme};\n${lines.join("\n")}\n}`,
    ...switches,
  ].join("\n");
}

/** Moves the lightness (down for light paper, up for dark) until the colour reads on every ground. */
function legible(colour: Lch, grounds: string[], minimum: number, towards: 1 | -1 | number): string {
  for (let l = colour.l; l >= 0 && l <= 1; l += towards * 0.005) {
    const hex = toHex({ ...colour, l });
    if (grounds.every((ground) => contrast(hex, ground) >= minimum + MARGIN)) return hex;
  }
  return towards > 0 ? "#ffffff" : "#000000";
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = toLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function toLinear(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`"${hex}" is not a colour like #1a2b3c.`);
  const channel = (text: string | undefined) => {
    const value = Number.parseInt(text ?? "", 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return [channel(match[1]), channel(match[2]), channel(match[3])];
}

function toLch(hex: string): Lch {
  const [r, g, b] = toLinear(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(A, B),
    h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  };
}

/** The nearest sRGB colour with this lightness and hue: the chroma is lowered until it fits. */
function toHex({ l, c, h }: Lch): string {
  for (let chroma = c; chroma >= 0; chroma -= 0.002) {
    const rgb = toRgb({ l, c: chroma, h });
    if (rgb.every((value) => value >= -0.0005 && value <= 1.0005)) return hex(rgb);
  }
  return hex(toRgb({ l, c: 0, h }));
}

function toRgb({ l, c, h }: Lch): number[] {
  const A = c * Math.cos((h * Math.PI) / 180);
  const B = c * Math.sin((h * Math.PI) / 180);
  const x = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const y = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const z = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}

function hex(rgb: number[]): string {
  return `#${rgb
    .map((value) => {
      const clipped = Math.min(1, Math.max(0, value));
      const encoded = clipped <= 0.0031308 ? clipped * 12.92 : 1.055 * clipped ** (1 / 2.4) - 0.055;
      return Math.round(encoded * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

if (import.meta.main) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: bun palette.ts <palette.json> [--table]");
    process.exit(1);
  }
  const parsed = JSON.parse(readFileSync(file, "utf8")) as PaletteInput & { palette?: PaletteInput };
  const input = parsed.palette ?? parsed;
  if (process.argv.includes("--table")) {
    const palettes = makePalette(input);
    for (const scheme of ["light", "dark"] as const) {
      console.log(`\n${scheme}`);
      for (const token of TOKENS) {
        const ground = token.startsWith("band") ? "band" : token === "button-text" ? "button" : "background";
        console.log(`  ${token.padEnd(15)} ${palettes[scheme][token]}  ${contrast(palettes[scheme][token], palettes[scheme][ground]).toFixed(1)} on ${ground}`);
      }
    }
    const found = problems(palettes, input.mode);
    console.log(found.length > 0 ? `\nToo low:\n  ${found.join("\n  ")}` : "\nEvery text pair passes.");
  } else {
    console.log(tokensCss(input));
  }
}
