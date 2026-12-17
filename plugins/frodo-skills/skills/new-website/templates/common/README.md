# %%title%%

%%description%%

%%intro%%

A fully static site: [Astro](https://astro.build) on [Bun](https://bun.sh).
How it is organised is in [docs/development.md](docs/development.md), how it
looks and sounds in [docs/design.md](docs/design.md); remaining work is in
[TODO.md](TODO.md).

## Requirements

@@if lfs
- Git with Git LFS (binary assets)
@@else
- Git
@@end
- [mise](https://mise.jdx.dev) for the pinned tools ([mise.toml](mise.toml));
  the install scripts below install it when missing

## Develop

Set up a machine once (again after the pinned tools change):

```sh
scripts/install.sh      # macOS and Linux
scripts\install.bat     # Windows (uses winget); from Git Bash, scripts/install.sh runs it
```

They install the tools in `mise.toml`, the Bun packages and the Git hooks, and
copy [.env.example](.env.example) to `.env` (local settings, not in Git; mise
reads it). Then:

```sh
@@if pm2
bun run dev:start       # or, in this terminal, mise run dev
@@else
mise run dev
@@end
```

The site is on http://127.0.0.1:4321.
@@if pm2

`bun run dev:start` runs the dev server under [pm2](https://pm2.keymetrics.io)
([ecosystem.config.cjs](ecosystem.config.cjs)); `dev:stop`, `dev:restart`,
`dev:status` and `dev:logs` go with it.
@@end

### Commands

The commands are mise tasks in [mise.toml](mise.toml) (`mise tasks` lists them);
arguments go after the task's name.

| Command | Purpose |
| --- | --- |
| `mise run dev` | The dev server |
| `mise run build` | Type-check and build the site into `dist/` |
| `mise run preview` | Serve `dist/` on http://127.0.0.1:4322 |
| `mise run shots` | Pictures of every built page, light and dark, wide and phone, in `tmp/screenshots/` |
| `mise run icons` | Make the icons and the social cards in `public/` again |
@@if cloudflare
| `mise run deploy` | Build, check and upload the site to Cloudflare Pages (`--dry-run` uploads nothing) |
@@end
| `mise run typecheck` | Type-check with `astro check` |
| `mise run check` | Biome's formatting and lint rules, without writing |
| `mise run lint` / `mise run format` / `mise run format:check` | Biome's lint rules / formatting / its check |
| `mise run fix` | Format and apply Biome's safe fixes |
| `mise run test` / `mise run coverage` | The unit tests / with coverage, failing below 80% |
| `mise run site:check` | The built pages: links, anchors, titles, descriptions, headings, alternative texts |
| `mise run test:e2e` | Every built page in a browser: accessibility (axe), layout, errors (`mise run e2e:browser` installs it once) |
| `mise run knip` | Unused files, exports and dependencies, and import cycles |
| `mise run spell` | Spelling, with typos ([typos.toml](typos.toml)) |
| `mise run links` | The links in the Markdown documents, offline, with lychee |
| `mise run audit` | Knip and `bun audit` |
| `mise run clean` | Remove build outputs and caches |
| `mise run ci` | Every check CI runs, in its order |

`SITE_BROWSER_CHANNEL=msedge` (or `chrome`) in `.env` uses an installed browser
for the pictures and the browser tests instead of Playwright's own.

## Publish

@@if cloudflare
`mise run deploy` uploads `dist/` to the Cloudflare Pages project
`%%cloudflareProject%%` (see [scripts/deploy.ts](scripts/deploy.ts) for setting it
up once, and `.env.example` for the two settings).
@@end
@@if netlify
On Netlify: build command `mise run build`, publish folder `dist`.
`public/_headers` has the headers it serves.
@@end
@@if githubpages
The Pages workflow (`.github/workflows/pages.yml`), run by hand, publishes to
GitHub Pages.
@@end
@@if !cloudflare !netlify !githubpages
`mise run build` writes plain files to `dist/`, which any static host can serve:
it should show `404.html` for an address that is not there.
@@end

The site's public address is `SITE_URL` in [src/site.ts](src/site.ts).

## Git conventions

[.gitattributes](.gitattributes) normalises text to LF, with CRLF for Windows
batch/command scripts.
@@if lfs
Binary pictures, fonts and videos use Git LFS; the install scripts set it up
after cloning.
@@end

[Lefthook](lefthook.yml) runs three hooks, installed by the install scripts:
before a commit, Biome formats the staged files and stages the result; on the
commit message, the first line must start with a prefix below; before a push,
the type-check. `git commit --no-verify` skips them; CI runs the same checks
anyway.

### Commit messages

The first line is `[prefix] What changed`, in the imperative, for example
`[fix] Keep the menu open after a tap`. One commit, one prefix. Git's own
`Merge`, `Revert` and `fixup!` messages are accepted as they are.

| Prefix | For |
| --- | --- |
| `[add]` | Something new: a page, a feature; its tests and docs come with it |
| `[fix]` | A bug fixed |
| `[remove]` | A page, file or dead code taken out |
| `[refactor]` | Code reorganised with the same behaviour |
| `[rename]` | Files or identifiers renamed or moved, nothing else |
| `[perf]` | Faster or smaller, same behaviour |
| `[look]` | Visual only: styles, icons, layout |
| `[docs]` | Documentation only |
| `[test]` | Tests only |
| `[fmt]` | Formatting only (large ones go in `.git-blame-ignore-revs`) |
| `[build]` | Tooling, scripts, CI and configuration |
| `[deps]` | Dependency updates |
| `[security]` | A fix for a vulnerability or an advisory |
| `[release]` | Version numbers and release notes |
| `[revert]` | Undoing an earlier commit by hand |
| `[init]` | The repository's first commit |

A change to the site's words alone is `[add]` (new text) or `[fix]`.

## Licence

See [LICENSE](LICENSE). The fonts and the pictures of others keep their own
licences, listed on the site's credits page.
