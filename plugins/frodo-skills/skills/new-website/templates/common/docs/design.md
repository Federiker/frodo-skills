# Design

How %%title%% looks and sounds, and why. Change this file with the look.

%%identity%%

## Where it lives

- **Colours**: `src/styles/tokens.css`, light first and dark second
  (`light-dark()`). Text pairs are at WCAG AA or better
  (`tests/unit/contrast.test.ts`). `second` is for marks and large text only.
- **Fonts**: `src/fonts.ts`, served by the site from their npm packages.
- **Sizes, spaces, corners**: `src/styles/shape.css`.
- **What makes it this site**: `src/styles/identity.css`.
- **Drawings**: `src/art/`, SVG in `currentColor` or in the tokens, so they
  follow the scheme. `mark.svg` is the mark in the header;
  `public/favicon.svg` is the same on its colour.
- **Icons and social cards**: made by `mise run icons` (`scripts/card.html` is
  the card).
