@@if blog|guide|faq
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** Markdown files in a folder per language; an entry's name is its path without the extension, `en-GB/first-post`. */
const markdown = (name: string) =>
  glob({
    pattern: "**/*.md",
    base: `./src/content/${name}`,
    generateId: ({ entry }) => entry.replaceAll("\\", "/").replace(/\.md$/, ""),
  });

@@end
@@if blog
/** The posts: the file's name is the address (`first-post.md` is /blog/first-post/). */
const blog = defineCollection({
  loader: markdown("blog"),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One sentence: the list's text and the link preview's. */
      description: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      /** A picture in src/assets/, with what it shows. */
      cover: image().optional(),
      coverAlt: z.string().optional(),
      /** Shown by the dev server only. */
      draft: z.boolean().default(false),
    }),
});

@@end
@@if guide
/** The guide's pages, in `order`: the file's name is the address (`start.md` is /guide/start/). */
const guide = defineCollection({
  loader: markdown("guide"),
  schema: z.object({
    title: z.string(),
    /** One sentence on what the page helps with: the card's text and the link preview's. */
    description: z.string(),
    order: z.number().int(),
  }),
});

@@end
@@if faq
/** The questions and their answers, in `order`. */
const faq = defineCollection({
  loader: markdown("faq"),
  schema: z.object({ question: z.string(), order: z.number().int() }),
});

@@end
export const collections = {
@@if blog
  blog,
@@end
@@if guide
  guide,
@@end
@@if faq
  faq,
@@end
};
