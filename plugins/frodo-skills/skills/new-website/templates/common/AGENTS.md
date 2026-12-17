# Project guidance

Setup and commands are in [README.md](README.md); how the site is organised
in [docs/development.md](docs/development.md); how it looks and sounds, and
why, in [docs/design.md](docs/design.md).

## Roadmap

- Read [TODO.md](TODO.md) before a task. Before finishing, update the items it
  touches: add work found, tick a slice only once done and verified (a stub
  is not done), and remove an item once it is done and documented.
- Write items as short lists of slices; keep others' entries and open
  decisions.

## Conventions

- %%english%% English in identifiers and docs. Visitors' text is in the
  site's languages (`src/strings/locales.ts`).
- No text in pages or components: it comes from `src/strings/<locale>/` with
  `t("area.key")`, or from Markdown in `src/content/`. Every language has the
  same keys. Apostrophes and quotation marks are typographic (’ “ ”).
- Addresses within the site go through `href(locale, path)`; every path ends
  with a slash.
- Colours come from `src/styles/tokens.css` only, sizes and spaces from
  `shape.css`. What makes this site itself is in `identity.css`; the other
  files are structure. A new colour pair carrying text joins
  `tests/unit/contrast.test.ts`.
- No inline `style` attributes or scripts from other hosts: the content
  security policy (`astro.config.ts`) blocks them.
- The site works without JavaScript; a script only adds to it.
- Every picture in `src/assets/` is listed in `src/data/credits.json`, with
  its author and licence (`"author": "own"` for the owner's). A picture, font
  or text without a licence that allows it here is not used.
- Nothing invented is presented as real: no made-up testimonials, people,
  figures, prices, awards or addresses.
- Small, cohesive files; `index.ts` only exports. Tests live in `tests/`.
- Coverage of `src/lib` and `src/strings` stays at 80% or more (CI fails
  below); new code comes with its tests.
- Report errors explicitly; never substitute empty or success-shaped values.
- No Docker or Python. Scripts are TypeScript run by Bun (`scripts/`).
@@if pm2
- The dev server runs under pm2 (`ecosystem.config.cjs`,
  `bun run dev:start` / `dev:stop`).
@@end
- The version is set once, in `package.json`.
- Commit messages start with a prefix (README, "Commit messages"): one commit,
  one prefix.

## Working here

- Scratch work goes in the gitignored `tmp/`: never secrets, never a build
  input; durable findings go in the docs.
@@if pm2
- Stop what you started (`bun run dev:stop`).
@@else
- Stop what you started.
@@end
- After a visible change, build, run `mise run shots` and look at the pictures:
  each scheme, wide and phone.
- Ask before deciding new dependencies (and their licences), analytics or
  anything else that sends visitors' data somewhere, addresses that change,
  and what the owner has not decided about the look.
- Never publish the site; the owner does.
- Before finishing, run the checks your change touches (`mise run ci` runs
  them all).
