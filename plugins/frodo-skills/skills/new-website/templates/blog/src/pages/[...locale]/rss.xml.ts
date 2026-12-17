import rss from "@astrojs/rss";
import type { APIContext } from "astro";

import { href, localePaths } from "../../lib/paths";
import { getPosts, postPath } from "../../lib/posts";
import { type Locale, translator } from "../../strings";

export const getStaticPaths = localePaths;

/** The posts as a feed, one per language. */
export async function GET({ site, props }: APIContext<{ locale: Locale }>) {
  const { locale } = props;
  const t = translator(locale);
  const posts = await getPosts(locale);
  return rss({
    title: t("common.siteName"),
    description: t("blog.description"),
    site: site ?? "",
    customData: `<language>${locale}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: href(locale, postPath(post)),
    })),
  });
}
