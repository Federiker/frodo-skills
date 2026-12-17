import { experimental_AstroContainer as AstroContainer } from "astro/container";
@@if react
import { getContainerRenderer } from "@astrojs/react/container-renderer";
import { loadRenderers } from "astro:container";
@@end
import { describe, expect, it } from "vitest";

type Page = Parameters<AstroContainer["renderToString"]>[0];
type Path = { params: Record<string, string | undefined>; props: Record<string, unknown> };

// Every page in src/pages, rendered as the build renders it, once for each language and entry its getStaticPaths
// gives: each must be a whole HTML page with one first-level heading.
const pages = import.meta.glob<{ default: Page; getStaticPaths?: () => Path[] | Promise<Path[]> }>(
  "../../src/pages/**/*.astro",
);

@@if react
const container = await AstroContainer.create({ renderers: await loadRenderers([getContainerRenderer()]) });
@@else
const container = await AstroContainer.create();
@@end
const cases: [string, string, Path | undefined][] = [];
for (const file of Object.keys(pages)) {
  const page = await pages[file]!();
  const paths = page.getStaticPaths ? await page.getStaticPaths() : [undefined];
  for (const each of paths) {
    const params = Object.values(each?.params ?? {}).filter(Boolean);
    cases.push([`${file.replace("../../src/pages/", "")} ${params.join("/")}`.trim(), file, each]);
  }
}

describe("every page", () => {
  it.each(cases)("renders %s", async (_, file, each) => {
    const page = await pages[file]!();
    const html = await container.renderToString(page.default, {
      ...(each ? { props: each.props, params: each.params as Record<string, string> } : {}),
      partial: false,
    });
    expect(html).toContain("</html>");
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  });
});
