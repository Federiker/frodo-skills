import { type CollectionEntry, getCollection } from "astro:content";

import type { Locale } from "../strings";
import { inLocale, slugOf } from "./entries";

export type Guide = CollectionEntry<"guide">;

/** The guide's pages in a language, in their order. */
export async function getGuides(locale: Locale): Promise<Guide[]> {
  return inLocale(await getCollection("guide"), locale).sort((a, b) => a.data.order - b.data.order);
}

/** A guide page's path without its language, as /guide/start/. */
export const guidePath = (guide: Guide) => `/guide/${slugOf(guide.id)}/`;
