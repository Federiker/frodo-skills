import { type CollectionEntry, getCollection } from "astro:content";

import type { Locale } from "../strings";
import { inLocale, slugOf } from "./entries";

export type Post = CollectionEntry<"blog">;

/** Every post in a language, the newest first; drafts only while developing. */
export async function getPosts(locale: Locale): Promise<Post[]> {
  const posts = await getCollection("blog", (post) => import.meta.env.DEV || !post.data.draft);
  return inLocale(posts, locale).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** A post's path without its language, as /blog/first-post/. */
export const postPath = (post: Post) => `/blog/${slugOf(post.id)}/`;
