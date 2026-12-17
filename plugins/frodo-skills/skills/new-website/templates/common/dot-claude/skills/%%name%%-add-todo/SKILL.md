---
name: %%name%%-add-todo
description: Adds work, bugs and owner decisions to %%title%%'s TODO.md and docs; finds where each belongs and whether it is already there, asks what is unclear, and commits only its own changes. No changes to the site. Use only when the owner asks for it.
argument-hint: "<what to add: work, a bug, a decision, an idea>"
disable-model-invocation: true
---

# Add to the TODO and the docs

To add: $ARGUMENTS. If nothing is given, ask for it first.

This skill writes TODO.md and the docs only: no pages, no styles, no text of
the site, however small the fix. A fix found on the way becomes an item.

- Another session may be working in this checkout: before the first edit run
  `git status` and leave files that already have changes alone; make small,
  exact edits; never `git add -A`, `git stash`, `git restore` or `git reset`.
- Read AGENTS.md, TODO.md (every section) and the docs the additions touch. For
  each addition find whether it is already there (extend that entry, or ask when
  it contradicts a recorded decision), where it belongs, and whether it is one
  line or a short list of slices. Owner decisions go in the docs, dated and
  marked as the owner's, with a short TODO item linking to them.
- Ask with the interactive question tool only what the TODO, the docs or the
  site do not already answer.
- Run `mise run spell` and `mise run links`, and fix only what you wrote.
- Commit only your own changes, as `[docs] <area>: <what was added>`; never
  push. If something is already staged, it is not yours: ask first.

Report what was added and where, the commit, and entries that looked stale
(offer to tidy them; do not tidy them yourself).
