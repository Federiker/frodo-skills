# Giving the site an identity

The template gives structure that is already right: spacing, readable measures,
accessible colours, a phone menu, print and reduced-motion behaviour. It gives
no identity, on purpose. A site that keeps the bare look, however correct, is
not finished.

The bar: quiet confidence, one idea carried all the way through, words and
drawings that belong to this subject and could not be moved to another site.

## 1. One idea

Before colours or fonts, find the idea in the subject: a material, a tool, a
place, a document it already produces (a tide table, a seed packet, a survey
sheet, a score, a timetable, a label), a way its people draw or write. Write it
as one sentence: "a beachcomber's notebook: pencil lines on sand-coloured
paper, finds laid out in a row with their names." Everything after serves that
sentence, and it opens docs/design.md.

Offer the owner three or four such ideas that are really different: one warm
and handmade, one precise and structural, one bold, one unexpected.

## 2. Colours

- Take them from the subject's own things (not from the word for it: an ocean
  site need not be blue). One accent, one second colour used sparingly, and
  greys tinted towards one side (`neutralHue`): the tint does more for the mood
  than the accent.
- `second` is guaranteed legible only as a mark or large text (3:1).
- Dark is its own design, not the light one inverted: choose `darkness` and a
  hue that suit the idea (ink, night water, soot, aubergine).
- Run `palette.ts --table` and look at the hex values it made. A very light
  accent (yellow, mint) is darkened a good deal for text on light paper: if that
  loses the colour, keep it as a field (`band`, via `light`/`dark`) and choose
  a darker accent.
- Use `band` (a strong field) once or twice per page at most, where it means
  something.

## 3. Type

- A display face with character for few words, a body face that disappears.
  Pair by contrast (a soft serif with a plain sans; a condensed grotesque with
  a bookish serif), or use one family well.
- Avoid the faces every generated site uses (Inter, Poppins, Montserrat, Space
  Grotesk, Playfair Display, DM Sans) unless the owner asks for them.
- Some worth knowing, all on Fontsource; check each with `fonts.ts`: Fraunces,
  Young Serif, Newsreader, Literata, Gloock, Bitter, Alegreya, Brygada 1918,
  Instrument Serif, Rokkitt, Bricolage Grotesque, Familjen Grotesk, Schibsted
  Grotesk, Hanken Grotesk, Atkinson Hyperlegible Next, Source Sans 3, Karla,
  Figtree, Anybody, Archivo, Big Shoulders Display, Sofia Sans Condensed, Red
  Hat Text, Commit Mono, Martian Mono, Courier Prime.
- A display face with one weight: set `--display-weight` to it.
- Set the scale in `shape.css` for the face: big soft serifs want tighter
  tracking and leading (-0.02em, 1.05); condensed faces want more size and
  looser tracking. Letters outside Latin: check the face has them.

## 4. Shape

Corners, lines and density say as much as colour. Decide them together in
`shape.css`: `--radius` 0 with 1px rules is a document; 14px with soft fields
is a home; 2px with dense grids is an instrument. Keep one language: do not mix
pill buttons with square cards.

## 5. The top of the page

Choose the hero's layout for the words and the art there are (`Hero.astro`):

- `centred`: a short title, an invitation, one picture below. Calm.
- `split`: a drawing that deserves half the window.
- `poster`: a field of colour and a title that can carry it; the art bleeds off
  its foot (`hero-poster` takes `band`'s colours).
- `editorial`: a large title across the page for a site of words.

Write the title as a plain claim in under nine words. The lead says what the
site is and for whom, in two sentences. One primary button. No small label above
the title, no row of badges, no counters.

## 6. The motif

Draw one family of things from the idea and use it in three or four places: the
mark, the hero's art, faint figures in the margins (`MarginFigure`), a divider
between sections, the list markers, the 404 page, the social card. Rules:

- SVG in `src/art/`, in `currentColor` and `var(--accent)` and the other tokens
  (an SVG imported as a component is inline, so the tokens work and both schemes
  follow), with one line weight, one kind of corner, one way of shading (none,
  hatching, flat).
- Give every drawing a real structure: build from the shapes of the thing
  (a limpet is a cone with ribs from its apex), not from decoration. Generate
  the repetitive parts (ribs, rings, waves, grids, contour lines) with a short
  script in `tmp/` and paste the paths: regular geometry with slight variation
  looks made; random blobs look generated.
- Look at every drawing at its real size, light and dark, before using it. If
  it does not read as the thing, simplify it, or choose a geometric motif
  instead (contours, a grid, a pattern, large type).
- No `style` attributes or `<style>` in the SVG (the security policy blocks
  them); presentation attributes are fine. Ids must be unique on the page.
- The mark must read at 16 pixels: few shapes, heavy strokes.
- `mark.svg` has `viewBox="0 0 64 64"`; the same drawing on its colour is
  `public/favicon.svg`.

With the owner's photographs, the motif can be how they are framed (a deckle, a
contact sheet, a caption in the margin) instead of drawings. They go in
`src/assets/` through Astro's `<Image>` with `widths` and `sizes`, and into
`credits.json`.

## 7. identity.css

This is where the idea becomes the site. Typically 100 to 250 lines: how section
titles are set (a rule, a number, a drop of colour, small caps), what separates
sections, what cards really are here (labels, index cards, specimens, tickets,
or no boxes at all: a list with rules often beats a grid of cards), how links
and buttons behave on hover, how the header sits, the prose's details, the
background (a grid, a grain drawn with gradients, a tint, or nothing: replace
the template's corner glow unless it fits).

Unlayered rules always win over the structure's, so no `!important`. Put sizes
in the tokens, not here.

Make at least two sections of the home page have layouts that are not the
template's own: a timeline, a labelled diagram, a table as a design, a list of
specimens, a pull quote across the page, a map drawn as SVG. Vary the rhythm: a
dense section after an airy one, not the same band repeated.

## 8. What to avoid

Purple-to-blue gradients; glass cards; emoji as icons; three equal cards with
icons as every section; a label in small capitals over each title; gradient
text; everything centred; a testimonial nobody gave; "Elevate", "Unlock",
"Seamless", "Discover the world of"; stock metaphors; a section that says
nothing; animation that delays reading.

## 9. The words

- Say what the thing is before why it is good. Concrete nouns, short sentences,
  the reader's words.
- Each section answers a question the reader has at that point. If it answers
  none, cut it.
- Buttons say what happens ("Read the guide", "Write to us").
- Alternative texts say what the picture shows; decorative drawings have
  `aria-hidden="true"`.
- Titles and descriptions for search: each page's own, the description 50 to
  155 characters.
- Where facts are missing, write around them or ask; note what is missing in
  TODO.md.

## 10. The preview

Offered before there is a site, so that the owner chooses with their eyes and not
from adjectives. `scripts/preview.ts` makes one self-contained HTML file with every
direction as a real page (over the same styles the site will have, so what is
chosen is what is built), a switch between them, light and dark, wide and phone,
and each one's idea, colours, and fonts with their licences.

Write it in the target's `tmp/` (out of Git; the renderer allows it there):

```json
{
  "language": "it",
  "locale": "it",
  "site": "Pietra su pietra",
  "nav": ["Guida", "Note"],
  "action": "Leggi la guida",
  "title": "Un muro che sta in piedi senza malta",
  "lead": "Come si legge, si ripara e si costruisce un muretto a secco.",
  "mark": "preview-src/mark.svg",
  "sections": "preview-src/sections.html",
  "directions": [
    {
      "id": "rilievo",
      "name": "Il foglio di rilievo",
      "idea": "Un disegno quotato: fili sottili su carta calce, angoli vivi.",
      "palette": { "accent": "#2f4a5a", "second": "#c23b22", "neutralHue": 100 },
      "fonts": { "display": "sofia-sans-condensed", "body": "source-sans-3" },
      "hero": "editorial",
      "shape": { "--radius": "0" },
      "art": "preview-src/section.svg",
      "css": "preview-src/rilievo.css"
    }
  ]
}
```

```sh
bun "<this skill's folder>/scripts/preview.ts" tmp/preview.json --shots
```

- `language` (`en` or `it`) is the working language, for the preview's labels;
  `locale` the site's. Everything outside `directions` is shared; a direction may
  give its own `title`, `lead`, `nav`, `action`, `mark`, `art` or `sections`. Files are
  relative to the JSON. `subset` is the fonts' script (`latin` by default).
- `palette` is palette.ts's input (with `mode` for one scheme); `fonts` are Fontsource
  ids, one family in `body` alone when there is no display face. A font without a
  free licence stops the run.
- `sections` is HTML: two or three sections that are **different in kind**, with the
  site's classes (`section`, `section-band`, `wide`, `section-intro`, `cards`,
  `split`…). Give each direction its own when its layout is part of the idea.
- `css` is the beginning of that direction's identity.css (30 to 80 lines): without
  it they are one site in three colours. `art` is a drawing of its own, made as
  section 6 says.
- The words are real and true, as in the site: never lorem ipsum, no invented fact.
- No script, no import and no other host in these files: the run refuses them.

Then, in this order:

1. **Look yourself** at the pictures `--shots` left in `tmp/preview/` (each
   direction light and dark, and on a phone), judge them as the next section
   says, and fix them. Where no browser is found for them, look in the built-in
   one. The directions must differ at a glance, with the names covered.
2. **Show it** to the owner, with what there is here:
   - a browser pane in the app: run preview.ts with `--serve` in the background and
     open http://127.0.0.1:4323/ in the pane (opened as a file it may be a still
     picture, whose buttons do nothing);
   - otherwise `--open`, which opens the owner's own browser. Say the file's path
     too;
   - where neither can be seen (a remote session), send the pictures or the file
     with the tool for that. Never publish it without asking.
3. **Ask** which one (or which parts of which), in the working language, each
   option with its letter and a line on what it means for the site. "Another round"
   and "mix" are always among the answers.
4. On changes, edit the files and run preview.ts again without `--serve`: the page
   shows it on a reload. Keep the letters of those that did not change.
5. When it is chosen, stop the server. The chosen palette, fonts, shape, CSS and
   drawings go into the site as they are (`palette` in the config, `shape.css`,
   `identity.css`, `src/art/`); what was not chosen stays in `tmp/` only.

## 11. Judging the pictures

With the screenshots open (of the preview, then of the site), ask of each:

1. With the name covered, could it be another site's? Then the idea is not
   there yet.
2. Where does the eye go first, second, third? Is that the right order?
3. Does the first screen at 1440 × 900 show the claim, the action and a part of
   the art? Does the phone's?
4. Are edges aligned: header, text, cards, footer? Any orphaned word in a
   title, any lone card in a row, any gap twice as large as its neighbours?
5. Is there a stretch of a whole screen with nothing in it, or two sections that
   look alike?
6. Do the drawings read as what they are? Does anything touch, clip or float?
7. In dark: are the drawings still visible, the fields distinct, nothing
   glaring? Does it have its own mood?
8. On the phone: does the title fit without breaking words, is the art the
   right size, is anything tiny or too wide?
9. Are inner pages as considered as the home page, or bare?

Fix, build and look again until the answers are good.
