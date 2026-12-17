/** A font the site serves itself, from its npm package (Fontsource), so nothing is fetched from elsewhere. */
export interface SiteFont {
  /** What it sets, as the CSS variable `--font-<role>` (src/styles/fonts.css). Without `display`, headings use `body`. */
  role: "display" | "body" | "mono";
  family: string;
  package: string;
  /** Its licence's SPDX name, shown on the credits page. */
  licence: string;
  /** The package's stylesheets the site imports. */
  stylesheets: string[];
}

export const FONTS: SiteFont[] = [
%%fontsList%%
];
