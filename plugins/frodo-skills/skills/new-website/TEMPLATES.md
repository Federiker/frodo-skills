# The templates

For changing this skill. `scripts/render.ts` copies the layers below, in this
order, into the target; a later layer's file replaces an earlier one at the
same path. The engine and its syntax are new-project's.

| Layer | When | What |
| --- | --- | --- |
| `common` | always | the site: tools, `.claude`, documents, scripts, layout, components, styles, strings, tests, Home, Privacy, Credits, 404 |
| `about`, `blog`, `guide`, `faq`, `contact` | their flag | the page or collection, its strings and its first file |
| `prose` | `blog`, `guide` or `faq` | `Prose.astro`: Markdown set in the site’s type, its wide tables and code reachable by keyboard |
| `italian` | the default language is Italian | the template's strings in Italian; it only replaces files the layers before it gave |
| `theme-switch` | `themeswitch` | `public/theme.js`, `ThemeSwitch.astro` |
| `analytics` | `analytics` | `Analytics.astro` |
| `pm2` | `pm2` | `ecosystem.config.cjs`, `scripts/pm2.ts` |
| `github`, `github-pages` | `github`, `githubpages` | the workflows, `renovate.json` |
| `cloudflare` | `cloudflare` | `scripts/deploy.ts` |
| `host-headers` | `cloudflare` or `netlify` | `public/_headers` |
| `mit`, `rights-reserved` | `mit` or not | `LICENSE` |

The renderer also writes `src/styles/tokens.css` (from `palette.ts`), and
`src/styles/fonts.css` and `src/font-files.ts` (from `font-choice.ts`). It sets two
flags itself, from `locale`: `italian` (`it…`) and `foreign` (anything but `en…`).

A string added to a template in English is added to `italian` too (the same file,
the same conditions). `preview.ts` reads `common`'s `base`, `layout`, `components`, `prose` and
`shape` styles as they are, so those must have no conditions, and writes the header
and hero as `SiteHeader.astro` and `Hero.astro` do: change them together.

## Syntax

- **Paths:** a segment starting with `dot-` becomes a dotfile (`dot-gitignore`
  → `.gitignore`), so the templates never act as this machine's own config, Git
  ignore rules or Claude skills.
- **`.tmpl`:** a trailing `.tmpl` is dropped (`SKILL.md.tmpl` → `SKILL.md`):
  a skill may hold only one `SKILL.md`, or claude.ai refuses the plugin.
- **Variables:** `%%name%%` in files and paths; `%%v.bun%%` is `versions.json`'s
  `bun`. An unknown one stops the render. In `.json`, `.jsonc` and `.ts` files
  a value is escaped for a double-quoted string; keep user text out of `.astro`
  files (it goes in the strings).
- **Conditions:** whole lines `@@if <condition>`, `@@else`, `@@end`, nestable.
  A condition is space-separated terms that must all hold; a term is flags
  joined by `|` (any of them), each optionally negated with `!`.
- In JSON, end every conditional entry with a comma: the renderer drops a comma
  before a closing bracket.

## Choices worth keeping

- Pages are in `src/pages/[...locale]/`, one file for every language, with the
  default language unprefixed; a site with one language is the same code.
- Content security policy with hashes (Astro's `security.csp`): no inline style
  attributes anywhere, so no Shiki highlighting and no `style=` in components.
- Colours are `light-dark()` pairs in hex, because `src/lib/tokens.ts` and the
  contrast test read them. `light-dark()` takes colours only, not numbers.
- Fonts come from Fontsource's stylesheets. Astro's npm font provider (7.4)
  cannot read local files on Windows, so it is not used.
- Vitest empties CSS by default (`css: true` in the config), and Astro's `sync`
  runs in a Node process of its own before the tests.
- The browser tests and pictures answer the analytics host themselves, so no
  visit is counted.

## Versions

`versions.json` holds every pinned version; `scripts/check-versions.ts`
refreshes it (`--write`). A new entry needs its source added to the script's
`SOURCES`.

## Checking a change

Render with many flags and with none into a short path and run everything; the
scaffold text is allowed there:

```sh
bun scripts/render.ts C:/Temp/t-site site.json
cd C:/Temp/t-site && git init -b main && cp .env.example .env && mise trust --yes mise.toml && mise install && bun install && mise run fix
mise run check && mise run spell && mise run links && mise run knip && mise run coverage
mise run icons && mise run build && bun scripts/check-dist.ts --allow-scaffold && mise run test:e2e
```

Render once with `"locale": "it"` too. `palette.ts`'s pairs and
`tests/unit/contrast.test.ts`'s are the same list: change both.
