---
name: %%name%%-next
description: Reports where %%title%% stands and what to do next, from TODO.md, the docs, the recent commits and the working tree. Read-only. Use when the owner asks what is next or where things stand.
argument-hint: "[area]"
---

# Where things stand, and what next

Area: $ARGUMENTS (the whole project when empty).

This skill only reads: no edits, no commits, no long-running processes.

1. Read AGENTS.md, TODO.md (every section, High first), VERIFICATION-TODO.md,
   docs/README.md and the documents for the area.
2. Look at `git log --oneline -20` and `git status --short` for work done or
   in progress that TODO.md does not show yet.
3. Run the quick checks if they are cheap (`mise run check`, `mise run
   typecheck`) and note failures; do not fix them.
4. Report briefly:
   - what is done since the last ticked items, and what is half-done;
   - what TODO.md has that is already done (stale entries) or missing;
   - the decisions waiting for the owner;
   - the next two or three slices, in order, each with why it comes first.

Offer to start the first slice or to record the stale entries with
`/%%name%%-add-todo`; do neither without a yes.
