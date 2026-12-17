import entries from "./credits.json";

/** A picture that is not the site's own: a file in src/assets/, who made it and the terms it is used on. */
export interface PictureCredit {
  /** The file, under src/assets/. */
  file: string;
  title: string;
  author: string;
  /** The licence's name, as "CC BY 4.0" or "Public domain". */
  licence: string;
  /** The licence's text. */
  licenceUrl: string;
  /** Where the picture was found. */
  source: string;
}

/**
 * Every picture in src/assets/ that the owner did not make. `author: "own"` marks one that was made for the site, so
 * that each file is accounted for (tests/unit/credits.test.ts); those are not listed one by one.
 */
export const pictureCredits = (entries as PictureCredit[]).filter((entry) => entry.author !== "own");
