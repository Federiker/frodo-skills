---
name: %%name%%-write
description: Writes or revises text for the %%title%% site (a page, a post, a guide page, an answer), in its voice and in every language it has, from facts the owner gives. Use when the owner asks for new or better text on the site.
argument-hint: "<what to write, with the facts>"
---

# Text for the site

To write: $ARGUMENTS. If nothing is given, ask for it first.

- Read docs/design.md (the voice), the strings and the pages around it.
- Use only facts the owner gave or the site already states. Ask for what is
  missing; never invent people, figures, prices, dates, quotations or places.
- Write in the default language first and show it before translating.
- Put it where it belongs: `src/strings/<locale>/` for a page's own text,
  `src/content/<collection>/<locale>/` for posts, guide pages and answers. Same
  keys and file names in every language; typographic apostrophes and quotation
  marks.
- Run `mise run spell`, `mise run test`, `mise run build` and
  `mise run site:check`, and look at the page (`mise run shots`).
- Do not commit unless asked; never push or publish.
