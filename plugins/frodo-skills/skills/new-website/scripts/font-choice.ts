// A font as fonts.ts reports it, and the files of the generated site made from it.

export interface FontChoice {
  /** What it sets: `display` (headings), `body` or `mono`. */
  role: "display" | "body" | "mono";
  /** The npm package, as `@fontsource-variable/fraunces`. */
  package: string;
  version: string;
  /** The family's name in that package's CSS, as `Fraunces Variable`. */
  family: string;
  /** The licence's SPDX name, as `OFL-1.1`. */
  licence: string;
  /** The package's stylesheets the site imports, as `index.css`. */
  stylesheets: string[];
  /** The file every page needs at once, preloaded. */
  preload: string;
  /** The generic family after it: `serif`, `sans-serif` or `monospace`. */
  generic: string;
}

const ROLES: FontChoice["role"][] = ["display", "body", "mono"];
const order = (fonts: FontChoice[]) => [...fonts].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));

/** The entries of `src/fonts.ts`: one per role the owner chose a font for. */
export function fontsList(fonts: FontChoice[]): string {
  return order(fonts)
    .map((font) =>
      [
        "  {",
        `    role: ${JSON.stringify(font.role)},`,
        `    family: ${JSON.stringify(font.family)},`,
        `    package: ${JSON.stringify(font.package)},`,
        `    licence: ${JSON.stringify(font.licence)},`,
        `    stylesheets: [${font.stylesheets.map((sheet) => JSON.stringify(sheet)).join(", ")}],`,
        "  },",
      ].join("\n"),
    )
    .join("\n");
}

/** The variable each role's font is named by. */
export function fontVariables(fonts: FontChoice[]): string[] {
  return order(fonts).map((font) => `  --font-${font.role}: "${font.family}", ${font.generic};`);
}

/** `src/styles/fonts.css`: the packages' stylesheets, and a variable per role. */
export function fontsCss(fonts: FontChoice[]): string {
  const imports = order(fonts).flatMap((font) =>
    font.stylesheets.map((sheet) => `@import "${font.package}/${sheet}";`),
  );
  return [
    "/* The fonts, served by the site from their packages (src/fonts.ts has their licences). A browser fetches only the",
    "   files of the scripts a page uses. */",
    ...imports,
    "",
    ":root {",
    ...fontVariables(fonts),
    "}",
    "",
  ].join("\n");
}

/** `src/font-files.ts`: the files the layout preloads. */
export function fontFilesModule(fonts: FontChoice[]): string {
  const preloaded = order(fonts).filter((font) => font.role !== "mono");
  return [
    "// The fonts every page needs at once, which the layout asks for before the styles do.",
    ...preloaded.map((font) => `import ${font.role} from "${font.package}/${font.preload}?url";`),
    "",
    `export const PRELOADED_FONTS = [${preloaded.map((font) => font.role).join(", ")}];`,
    "",
  ].join("\n");
}
