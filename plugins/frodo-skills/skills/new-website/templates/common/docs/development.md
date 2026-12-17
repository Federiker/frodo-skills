# Organisation and tooling

How the site is organised and checked, and the owner decisions behind it.
Setup is in the [README](../README.md).

## Decisions

Owner decisions, %%date%%, when the site was set up:

%%decisions%%

## Layout

- `src/site.ts`: the address, the navigation and the footer.
- `src/pages/[...locale]/`: the pages, one file each for every language. The
  default language has no prefix; the others have theirs (`/it/about/`).
- `src/layouts/Layout.astro`: the document around every page: head, header,
  footer.
- `src/components/`: the pieces the pages are made of.
- `src/strings/<locale>/`: the text, one JSON file per area, typed:
  `t("home.title")`. To add a language: copy the default one's folder,
  translate it, add it to `src/strings/locales.ts`, translate the Markdown in
  `src/content/*/<locale>/`, and run `mise run icons` for its social card.
@@if blog|guide|faq
- `src/content/`: the Markdown, a folder per language in each collection
  (`src/content.config.ts`). A file's name is its address, the same in every
  language.
@@end
- `src/lib/`: addresses, entries, colours read from the styles.
- `src/data/credits.json`: whose pictures these are.
- `src/art/`: drawings (SVG). `src/assets/`: pictures, made small and
  responsive by Astro's `<Image>`. `public/`: files served as they are.
- `src/styles/`: see [Design](design.md).

## Tooling

- **Tools** are pinned in `mise.toml` (with `mise.lock`); `mise run <task>`
  runs every command (`mise tasks` lists them).
- **Bun** is the package manager and runs every script (`scripts/`, in
  TypeScript); Astro, Vitest and Playwright run on Node.
- **Astro** builds plain files: no server.
@@if react
  React components are for the parts that need it (`client:visible`).
@@end
  Its fonts, images and content security policy features are used as they
  come; the policy lets a page load only what the site serves, so no inline
  styles.
- **Biome** formats and lints TypeScript, JSON and CSS (`biome.json`, 120
  columns; not `noDescendingSpecificity`: cascade layers say what wins); **`astro check`** checks types, the pages' included; **Knip** finds
  unused files, exports and dependencies.
- **Vitest** renders every page in every language (Astro's Container API) and
  checks the strings, the colours' contrast and the credits.
- **`scripts/check-dist.ts`** checks the built pages; **Playwright** with
  **axe** opens each of them, light and dark, wide and phone.
- **typos** checks spelling (`typos.toml`) and **lychee** the links in the
  Markdown documents, offline (`lychee.toml`).
- **Lefthook** runs the Git hooks (`lefthook.yml`).
@@if pm2
- **pm2** (from mise, so its one daemon per user outlives any project) runs
  the dev server (`ecosystem.config.cjs`). No Docker.
@@end
- **Claude Code**: `.claude/settings.json` allows the project's own commands
  and formats each file an agent edits (`scripts/claude-format.ts`).
- Coverage must stay at 80% or more; `mise run ci` runs every check in CI's
  order.
