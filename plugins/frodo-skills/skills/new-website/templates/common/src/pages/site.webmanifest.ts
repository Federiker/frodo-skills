import type { APIRoute } from "astro";

import { colour, readSchemes, readTokens } from "../lib/tokens";
import { DEFAULT_LOCALE, translator } from "../strings";
import tokensCss from "../styles/tokens.css?raw";

/** The site's name, colours and icons, for a phone's home screen. */
export const GET: APIRoute = () => {
  const t = translator(DEFAULT_LOCALE);
  const background = colour(readTokens(tokensCss), "background", readSchemes(tokensCss)[0] ?? "light");
  return new Response(
    JSON.stringify({
      name: t("common.siteName"),
      short_name: t("common.siteName"),
      start_url: "/",
      display: "browser",
      background_color: background,
      theme_color: background,
      icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
    }),
    { headers: { "content-type": "application/manifest+json" } },
  );
};
