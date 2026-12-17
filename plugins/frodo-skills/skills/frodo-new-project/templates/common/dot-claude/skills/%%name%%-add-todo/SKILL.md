---
name: %%name%%-add-todo
description: Adds work, bugs, checks and owner decisions to %%title%%'s TODO.md, VERIFICATION-TODO.md and docs; finds where each belongs and whether it is already there, asks what is unclear, and commits only its own changes. No product code. Use only when the owner asks for it.
argument-hint: "<what to add: work, a bug, a decision, an idea>"
disable-model-invocation: true
---

# Add to the TODO and the docs

To add: $ARGUMENTS. If nothing is given, ask for it first.

This skill writes TODO.md, VERIFICATION-TODO.md and the docs only: no
product code, no tests, no fixes, however small. A fix found on the way becomes an item.

## Other sessions

Another session may be working in this checkout at the same time. Assume one
is:

- Before the first edit, run `git status` and `git diff --stat`, and note
  which files already have changes that are not yours: do not edit them away,
  revert, reformat, stage or commit them.
- Read a file again just before editing it, and change it with small, exact
  edits, so a change written meanwhile is not lost.
- Never run `git add -A`, `git add .`, `git commit -a`, `git stash`,
  `git checkout -- <file>`, `git restore` or `git reset` on files you did not
  change alone.

## Place each addition

Read AGENTS.md, TODO.md (every section), VERIFICATION-TODO.md and the docs the
additions touch;
check the code only to place an item or to confirm a bug is real (say if you
could not confirm it). For each addition, find:

- **Whether it is already there**, perhaps worded differently or decided
  otherwise: extend that entry, or ask when the request contradicts a
  recorded decision.
- **Where it belongs:** Bugs, Features, Maintenance (tests, coverage,
  tooling, stored data's versions) or Release (licences, installers,
  publishing), at High, Medium or Low priority: where the owner says,
  otherwise Medium. A check that needs a real environment goes in
  VERIFICATION-TODO.md, in the group of the work it checks.
- **What it is:** one line for a small task, or a short list of slices. A bug
  says when it was found ("found <date>"), where, and what goes wrong.
- **What is decided:** an owner decision for work not yet built goes in its
  TODO item, dated and marked as the owner's; one about what is built goes in
  its document under docs/, which describes the project as it is, with no
  decision history. Do not invent decisions.

Ask with the interactive question tool, in small batches, concrete options
with a recommended one first, only what the TODO, the docs or the code do not
already answer.

## Write and commit

- Follow TODO.md's rules at its top and the style of the entries around the
  new one.
- Run `mise run spell` and `mise run links`, and fix only what you wrote.
- Commit only your own changes, as `[docs] <area>: <what was added>`; never
  push. If something is already staged, it is not yours: ask before
  committing.

## At the end

A short report: what was added and where, the decisions recorded, the commit,
anything left uncommitted and why, and entries that looked stale (offer to
tidy them; do not tidy them yourself).
