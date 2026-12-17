# The questions, and the config they set

Ask only what the description leaves open. Recommended option first. At most
four questions per AskUserQuestion call and four options per question: split a
long list over two questions. The options below are kinds of answers: write the
real ones for this subject. With an owner who works in Italian, the wording is in
`italian.md`.

## Round 1: the site

1. **Name** (`title`, `name`). Two or three names drawn from the subject, and
   "I have one". From the chosen one: `title` = `Salt & Stone`, `name` =
   `salt-and-stone` (kebab-case, for the package and the `.claude` skills).
2. **What it is about, and what for.** The subject in a sentence, then what a
   visitor should be able to do: learn something, contact someone, buy or book
   elsewhere, follow along, look something up.
3. **Audience**: who comes, what they know already, on what device.
4. **What kind of site it mostly is**: one page; a few pages; a blog or
   magazine; a guide or documentation; a portfolio or catalogue.

## Round 2: what is on it

5. **Pages** (multi-select; flags `about`, `guide`, `blog`, `faq`, `contact`;
   any other page is written by hand: work, prices, events, team, menu,
   gallery, press). Home, Privacy, Credits and a 404 page are always made.
   Recommend the fewest that serve the purpose.
6. **The home page's sections** (multi-select, written for the subject: what it
   is, how it works, a story, a list of things, latest posts, a call to act).
7. **The one main action** (`HEADER_ACTION` in `src/site.ts`, the hero's
   button): where it leads, or none.
8. **What the owner has**: text, facts, pictures, a logo; or nothing yet. Ask
   where they are. Ask which facts may be stated (places, dates, people,
   prices), since none will be invented.

## Round 3: the look

Read `design.md` first and offer directions made for this subject.

Ask first **how to choose the look** (with 11, since the preview needs it, and
any brand colours or colours to avoid):

- **a preview in the browser** (Recommended): three or four whole directions, each
  with its own palette, fonts, drawings and the site's real title and lead, in
  light and dark, wide and as a phone. It then replaces 9, 10 and 12 with one
  question: which one (or a mix, or another round);
- **descriptions only**: 9, 10 and 12 below, quicker;
- **you choose**: choose, say why, and show it in the plan.

After the preview's choice, ask of 10, 12 and 13 only what is still open. A
second round shows variants of the chosen one, not new ideas, unless the owner
wants those.

9. **Direction**: three or four ideas, each named and described in a sentence
   (what it draws on, how the top of the page looks, what the motif is).
10. **Colours**: three palettes as hex values with a word each on where they
    come from, and "I have brand colours" (then ask for them; they are used
    exactly through `light`/`dark` in the palette).
11. **Light and dark** (flags): both, following the visitor's system
    (Recommended, no flag); both with a switch in the header (`themeswitch`);
    light only (`lightonly`); dark only (`darkonly`).
12. **Typography**: three pairs of real fonts with their licences (check each
    with `scripts/fonts.ts` before offering it), and one single family.

## Round 4: shape and words

13. **Shape**: the corners and density (soft and roomy; crisp and dense;
    square and spare), and how much movement (none; a little; none at all for
    everyone).
14. **Pictures**: drawn for the site as SVG (Recommended when there are none);
    the owner's photographs; public-domain or CC pictures, credited; none.
15. **Logo**: draw a simple mark (Recommended); the owner has one (ask for the
    file); the name alone.
16. **Voice**: three, each with a sample sentence about this subject.

## Round 5: languages and terms

17. **Languages**: the default one and any others, each with its address
    (`/it/`). Recommend the language the owner works in as the default. Every
    language is a full translation to keep up to date.
18. **English** for code and documents (`english`, `typosLocale`): UK
    (Recommended; `"UK"`, `"en-gb"`) or US (`"US"`, `"en-us"`).
19. **Licence** (`license`, flag `mit`): all rights reserved (Recommended;
    `"UNLICENSED"`); MIT for the code, the content reserved (`mit`, `"MIT"`);
    MIT and the content under CC BY 4.0 (`mit`, and say so in the footer, the
    credits page and the README). Ask whose name goes in the copyright line
    (`copyright`): the site's name is the default, never the owner's unless
    given.
20. **Contact** (with `contact`; `contactEmail`): an address meant to be public,
    a form service the owner names (its endpoint then joins `form-action` in
    the policy in `astro.config.ts`), social profiles, or none yet.

## Round 6: where it lives

21. **Address** (`url`): the domain if there is one; otherwise a placeholder
    ending in `.example`, to change in `src/site.ts` before publishing. Never
    look up or register a domain.
22. **Host** (flags): Cloudflare Pages (`cloudflare`, `cloudflareProject`:
    `mise run deploy` with Wrangler; Recommended); GitHub Pages (`githubpages`:
    a workflow run by hand; only at the root of an address, so a custom domain
    or `<user>.github.io`); Netlify (`netlify`); another or undecided (no flag:
    plain files in `dist/`).
23. **Analytics and privacy** (flag `analytics`): none (Recommended); a
    cookieless counter (Plausible, Umami, GoatCounter, Cloudflare Web
    Analytics), for which see below. Anything with cookies needs consent, which
    this template does not do: say so.
24. **GitHub, LFS and the dev server** (flags): `github` (Actions checks, weekly
    advisories, Renovate); `lfs` (recommend with photographs or video); `pm2`
    (the dev server under pm2, as the owner's other projects; Recommended).

## When something interactive is wanted

Filters, a calculator, a map: plain Astro with a small `<script>` first. Flag
`react` adds React islands when that is not enough; ask, since it adds a library
to the pages that use it. Third-party embeds (video, maps, social posts) bring
trackers and need their host in the policy: offer a picture that links instead.

## Every flag

| Flag | What it adds |
| --- | --- |
| `about` | `/about/` |
| `guide` | `/guide/`: an ordered collection with a list beside each page, contents, previous and next |
| `blog` | `/blog/` and its posts, and an RSS feed per language |
| `faq` | `/faq/`: questions that open, a Markdown file each |
| `contact` | `/contact/` |
| `themeswitch`, `lightonly`, `darkonly` | a light and dark switch; one scheme only (at most one of the three) |
| `react` | React islands |
| `analytics` | a visit counter's script, allowed by the policy |
| `pm2` | `ecosystem.config.cjs`, the `dev:*` scripts |
| `github` | `.github/workflows/`, `renovate.json` |
| `githubpages` | the publishing workflow; sets `github` |
| `cloudflare` | `mise run deploy`, `_headers` |
| `netlify` | `_headers` |
| `lfs` | LFS rules, LFS in the install scripts and CI |
| `mit` | the MIT licence (all rights reserved without it) |

## Every variable

| Variable | Example | Needed |
| --- | --- | --- |
| `name` | `salt-and-stone` | always |
| `title` | `Salt & Stone` | always |
| `description` | one sentence, up to about 155 characters | always |
| `locale` | `en-GB`: the default language's tag | always |
| `language` | `English`: its own name | always |
| `url` | `https://saltandstone.example`, with no slash at the end | always |
| `english`, `typosLocale` | `UK`, `en-gb` | always |
| `license` | `UNLICENSED` | always |
| `copyright` | `Salt & Stone` | always |
| `contactEmail` | an address meant to be public | optional, with `contact` |
| `cloudflareProject` | `salt-and-stone` | optional: `name` |
| `analyticsScript`, `analyticsAttributes`, `analyticsConnect` | see below | with `analytics` |
| `intro`, `identity`, `decisions` | Markdown | optional: left as `<!-- scaffold: fill in -->` to write after rendering |

With a default language other than English, the renderer leaves the site's text
out of typos. In Italian (`it`, `it-…`) it also gives the template's own texts
(navigation, 404, privacy, credits) translated; in any other language translate
them as well as writing the new ones.

`fonts` is `scripts/fonts.ts`'s output. `palette` takes `accent` (hex), and
optionally `second`, `neutralHue` (0–360), `neutralChroma` (0 to 0.04),
`lightness` (0.9–1), `darkness` (0.12–0.3), and `light` and `dark` with colours
used exactly as given (`{ "light": { "button": "#c8102e" } }`); the script says
which pairs such a colour makes too faint, and then the owner decides: adjust
the colour, or use it only where no text depends on it.

### Analytics

Check the provider's current documentation for its script before writing these.
`analyticsAttributes` is a TypeScript object; `analyticsConnect` the origins it
sends to.

| Service | `analyticsScript` | `analyticsAttributes` | `analyticsConnect` |
| --- | --- | --- | --- |
| Plausible | `https://plausible.io/js/script.js` | `{ "data-domain": "<domain>" }` | `https://plausible.io` |
| Umami | `https://cloud.umami.is/script.js` | `{ "data-website-id": "<id>" }` | the host its script reports to |
| Cloudflare Web Analytics | `https://static.cloudflareinsights.com/beacon.min.js` | `{ "data-cf-beacon": "{\"token\": \"<token>\"}" }` | `https://cloudflareinsights.com` |
| GoatCounter | `https://gc.zgo.at/count.js` | `{ "data-goatcounter": "https://<code>.goatcounter.com/count" }` | `https://<code>.goatcounter.com` |

Then finish the privacy page's `analytics` string: which service, what it
records, for how long, as the service's own documentation says.

## Ports

| Port | What |
| --- | --- |
| 4321 | the dev server |
| 4322 | the built site (`mise run preview`, `test:e2e`) |
| 4323 | the preview of the looks (`scripts/preview.ts --serve`), only while choosing |
