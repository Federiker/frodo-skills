---
name: new-website
description: Makes a new standalone static website (Astro on Bun) about any subject, in an empty folder; checks for mise (and offers to install it), asks many questions (name, subject, audience, colours, fonts, voice, languages, pages, hosting, licence), offers a preview of the looks in the browser, then designs and builds the site with its own identity, light and dark, accessible, and checks it and looks at it. Works in English or Italian. Use when the owner asks for a new website, site, landing page, blog, portfolio, or documentation or guide site, or to create a site about something; in Italian too ("crea un nuovo sito", "fammi un sito web", "voglio un sito su…"). Not for an app, server, command-line program, or a site inside a larger project (that is new-project), nor for changing a site that exists.
argument-hint: "<what the website is about, in English or Italian>"
---

# A new website

The site, in the owner's words: $ARGUMENTS

## The language

Work with the owner in the language they launched the skill in, English or
Italian: the language of the words above, or, when those are empty or only a
name, of the message that started it. If neither settles it (nothing written,
`/frodo-skills:new-website` alone, a bare name or address), make that the **first
question**, before anything else, in both languages:

> In che lingua lavoriamo? / Which language shall we work in?
> *Italiano* · *English*

**Italian: read `italian.md` now.** Every question, option, plan, preview,
progress note and report is then in Italian, in its wording; the steps and rules
are the same. If the owner changes language, change with them. Another language:
work in it the same way (the preview's labels are in English or Italian only).

The site's own language is another matter: question 17 asks it, and the working
language is its recommended answer.

Then, if the owner has not said what the site is about, ask that (plain chat, one
question) and wait.

This skill's folder (the one holding this file) has:

- `questions.md`: the questions to ask, round by round, and how answers map to
  the config;
- `italian.md`: the questions in Italian, and what a site in Italian needs;
- `design.md`: how to give the site an identity of its own, and how to preview it
  (read it before proposing any look, and again before building);
- `scripts/`: `fonts.ts` (looks fonts up and checks their licences),
  `palette.ts` (makes the colours), `preview.ts` (shows the looks in a browser
  before there is a site), `render.ts` (renders the templates),
  `check-versions.ts` (refreshes the pinned versions);
- `templates/<layer>/` and `versions.json`: what is rendered;
- `TEMPLATES.md`: how the templates work, only for changing this skill.

## Rules

- **Astro, static, on Bun.** Scripts are TypeScript run by Bun; never Docker,
  Python or another package manager. If the owner needs sign-in, a database, a
  basket or server code, say that a static site cannot do it, offer the closest
  static way (a link to a shop, a form service), or `new-project`.
- **The target is the current working directory**, unless the owner names
  another folder. It must be empty apart from `.git`, `.claude` and `tmp`:
  otherwise stop, say what is there, and ask. Never delete, move or overwrite
  anything in it; the renderer refuses to as well.
- **The subject is the owner's, and so are the facts.** Never invent as real:
  people, testimonials, customers, figures, prices, dates, awards, addresses,
  opening hours, events. Where the owner gave none, leave the section out or
  ask. General knowledge of the subject is fine when you are sure of it.
- **An identity of its own**: nothing from another site of the owner's (no
  name, logo, palette, motif or copy), and not the templates' bare look.
- **Licences**: fonts only through `scripts/fonts.ts`. Pictures only the
  owner's, drawn for the site, or under a licence that allows the use (public
  domain, CC0, CC BY, CC BY-SA), checked at the source and recorded in
  `src/data/credits.json`. Text is written for the site, never copied.
- **Private by default**: no analytics, cookies, third-party fonts, embeds or
  scripts unless the owner chose them. Publish no personal detail (an e-mail
  address, a surname, an address) that the owner did not give for the site.
- Never push, create a remote repository, register or buy a domain, or publish
  the site. The owner does.
- Do not loosen a lint, a check, the contrast or the 80% coverage threshold to
  make the site pass; fix the site.

## 1. mise

```sh
mise --version
```

If it is not found, look where installers put it before concluding it is
missing (Windows: `%LOCALAPPDATA%\Microsoft\WinGet\Links\mise.exe`, or
`%LOCALAPPDATA%\Microsoft\WinGet\Packages\jdx.mise_*`; macOS and Linux:
`~/.local/bin/mise`, Homebrew). Missing: ask, with the interactive question
tool, whether to install it, saying what it is (it installs the pinned Bun,
Node and checkers for this project) and the command that would run:

| System | Command |
| --- | --- |
| Windows, with winget | `winget install --id jdx.mise --exact --accept-source-agreements --accept-package-agreements` |
| Windows, with Scoop only | `scoop install mise` |
| macOS, with Homebrew | `brew install mise` |
| macOS without it, Linux | `curl -fsSL https://mise.run \| sh` |

The options: install it (Recommended); I will install it myself (stop and wait);
do not install. **Install only on a yes.** On a no, stop: everything after needs
it. After installing, a new program is not on this shell's PATH yet: call it by
its full path, or add its folder to PATH for the session. Check `mise --version`
again, and that it is at least `versions.json`'s `mise`; if older, ask before
`mise self-update` (or the package manager's upgrade).

Where `bun` is not found, run this skill's scripts through mise:
`mise exec bun@<versions.json's bun> -- bun …`.

## 2. Ask

Read `questions.md` and `design.md`. Work out what the description already
answers, then ask the rest with the interactive question tool (AskUserQuestion),
in rounds of at most four questions, concrete options with the recommended one
first (marked "(Recommended)"), each saying what it changes. Without that tool,
ask numbered choices in chat. Derive the options from this subject: names, real
palettes (with hex values), real font pairs, real page lists. Never offer generic
placeholders.

This skill asks a lot on purpose: usually five or six rounds. Never ask what the
description or an earlier answer settles. If the owner says "you choose", choose,
say what you chose, and go on.

**Offer a preview of the looks** in round 3 (`questions.md`). On a yes, follow
design.md's "The preview": make the directions, look at them yourself, show them,
ask which one, and go round again for as long as the owner wants changes. On a
no, describe them; the owner can ask for the preview at any time.

## 3. Show the plan and get the go-ahead

Make the colours first, so that what is shown is real:

```sh
bun "<this skill's folder>/scripts/palette.ts" tmp/palette.json --table
```

Show, briefly:

- name, address, languages, licence, host;
- the pages, with a line each, and the home page's sections in order;
- the look in five or six sentences: the idea behind it, the palette (hex),
  the fonts and their licences, the hero, the motif, what it will *not* look
  like. With a preview, say that it is the one chosen and what will change
  from it; without, offer one now;
- the main title and lead, written, in the owner's language;
- what is still missing from the owner (pictures, facts, an address).

Then one question: go ahead (and commit the result as `[init] Init`), go ahead
without committing, or change something (a preview among the changes).

## 4. Refresh the versions

```sh
bun "<this skill's folder>/scripts/check-versions.ts" --write
```

It checks every entry of `versions.json` against its registry and updates the
file. Without network access, keep it as it is and say so.

## 5. Render

Look the fonts up (each must be named by its Fontsource id), then write the
config to `tmp/site.json` in the target (it stays there, out of Git, as a
record) and render from the target:

```sh
bun "<this skill's folder>/scripts/fonts.ts" display=<id> body=<id> [mono=<id>] [--italic] [--subset=latin]
bun "<this skill's folder>/scripts/render.ts" . tmp/site.json
```

```json
{
  "flags": ["about", "blog", "pm2", "cloudflare"],
  "vars": {
    "name": "salt-and-stone",
    "title": "Salt & Stone",
    "description": "One sentence, shown by search engines.",
    "locale": "en-GB",
    "language": "English",
    "url": "https://saltandstone.example",
    "english": "UK",
    "typosLocale": "en-gb",
    "license": "UNLICENSED",
    "copyright": "Salt & Stone"
  },
  "fonts": ["…what fonts.ts printed, as objects…"],
  "palette": { "accent": "#1f6f78", "second": "#d9633c", "neutralHue": 80 }
}
```

`questions.md` lists every flag and variable. The renderer stops without
writing anything on an unknown flag, a missing variable or a file that already
exists.

## 6. Install

From the target (Git Bash or PowerShell both work). Send long output to a file
in `tmp/` and read only what matters.

```sh
git init -b main                 # only when there is no .git yet
cp .env.example .env
mise trust --yes mise.toml
mise install
bun install
lefthook install
mise run e2e:browser             # Playwright's Chromium, about 150 MB; see below
mise run fix
```

`mise run e2e:browser` downloads a browser: skip it when the right one is
already there (it then does nothing), or set `SITE_BROWSER_CHANNEL=msedge` (or
`chrome`) in `.env` to use the one installed.

If a program is not found although mise installed it, prefix the command with
`mise exec --`.

## 7. Design and build

The render is structure with no identity and scaffold text. Now make the site,
following `design.md`:

1. **The shape**: `src/styles/shape.css` (type scale, spaces, corners), then
   `src/styles/identity.css` (what makes this site itself).
2. **The drawings**: the mark (`src/art/mark.svg` and `public/favicon.svg`), the
   hero's art, the motif for the margins or between sections, the social card
   (`scripts/card.html`).
3. **The words**: every string in `src/strings/<locale>/`, then the Markdown in
   `src/content/`. Write for this audience in the chosen voice; short sentences,
   concrete nouns, no filler, no invented facts.
4. **The pages**: the home page's own sections in place of the sample's; the
   pages the owner asked for that no flag made (copy an existing page's shape;
   a page per kind of thing becomes a content collection, as `blog` is one);
   `src/site.ts`'s navigation, footer and header action. Remove components,
   strings and styles left unused (Knip finds the files).
5. **Other languages**: copy `src/strings/<default>/` and the Markdown folders,
   translate them fully (not only the visible half: descriptions, labels and
   alternative texts too), add the language to `src/strings/locales.ts`.
   Add to `typos.toml` the folders typos cannot read (it knows English only):
   `extend-exclude = ["src/strings/it/**", "src/content/**/it/**"]`.
6. **Every `scaffold: fill in`**, in the documents too
   (`grep -rn "scaffold: fill in" . --exclude-dir=node_modules --exclude-dir=tmp --exclude-dir=dist`):
   the README's introduction, docs/design.md (the identity and the voice),
   docs/development.md's Decisions (each answer from the questions as an owner
   decision, with today's date), TODO.md (what is left).
7. `mise run icons`, again whenever the mark, colours, fonts or tagline change.

Edit files with the editing tools: on Windows, Bash heredocs, `bun -e` and sed
lose backslashes and blank lines.

**When the home page stands** (1 to 4, its words and drawings real), look at it
yourself, then ask whether the owner wants to see it before the other pages are
made. On a yes, start the dev server (`bun run dev:start` with `pm2`, otherwise
`mise run dev` in the background) and show http://127.0.0.1:4321/ as design.md's
"The preview" says; ask for a verdict (go on, some changes, another direction),
make the changes while the page reloads by itself, and ask again until it is
right. Stop the server afterwards unless the owner wants it left running. If the
owner said at the plan not to be asked again, go on without asking.

## 8. Check

```sh
mise run fix
mise run ci
```

Fix every failure in the site and run it again until it passes. A task can be
run alone (`mise run site:check`, `mise run test:e2e`); `test:e2e` reads the
last build.

With `pm2`, also `bun run dev:start`, check that http://127.0.0.1:4321/
answers, `bun run dev:stop`, and check that the port is free. pm2's daemon is
shared by every project of this user: never `pm2 kill` or touch other
namespaces.

## 9. Look

```sh
mise run build
mise run shots
```

**Open the pictures and look**: the home page in all four (light and dark, wide
and phone), and every other kind of page at least once light and once dark, one
of them phone. Judge them as design.md's last section says, and fix what is
wrong: this step usually finds three to ten things the checks cannot. Look
again after fixing. Passing checks are not a design.

Also try by hand (the built-in browser, or a small Playwright script in `tmp/`)
whatever moves: the phone menu, the theme switch, the language switch, a form.

## 10. Commit

When the owner said to commit: `git add --chmod=+x scripts/install.sh`, then
`git add -A`, check with `git status` that `.env`, `tmp/`, `node_modules/`,
`dist/`, `.astro/` and `coverage/` are not staged (and that `bun.lock`,
`mise.lock` and `public/`'s icons and cards are), and commit as `[init] Init`
(the commit-msg hook checks the prefix; never skip the hooks). Never push.
With the `github` flag, offer to create the repository with `gh repo create`
(private unless the owner says otherwise) and do it only on a yes.

## 11. Report

A short report: the pages made; the look and why; the decisions recorded (and
where); the checks run and their results (say plainly if any did not pass or was
skipped); what was looked at; how to start (`bun run dev:start` or
`mise run dev`, then http://127.0.0.1:4321/) and how to publish, which the owner
does; what the owner still has to give; and what was not verified (the published
site, a real phone, a screen reader, translations not read by a native speaker,
GitHub Actions).
