---
name: bugs
description: Hunts bugs in a project — wrong results, crashes, lost or damaged data, races between threads or requests, behaviour that differs from the docs — proves each with a failing test, fixes it and commits; also takes the roadmap's open bugs. Use only when the owner starts it.
argument-hint: "[a package, an area or a feature; 'open' for the roadmap's Bugs only; empty for the recent changes]"
disable-model-invocation: true
---

# Bugs, found and fixed

Scope: $ARGUMENTS. Empty: the roadmap's open bugs, then the code the last 30
commits changed. `open`: the open bugs only. A package, an area or a feature
takes that code and what it calls.

The owner may leave this run unattended: nothing waits for an answer.

## Start

- `git status`: leave changes that are not yours alone; never commit
  anyone else's.
- Read the project's rules (`AGENTS.md`, `CLAUDE.md`, the README: its
  conventions, checks and commit messages), the roadmap (`ROADMAP.md`, else
  `TODO.md`: its rules and Bugs), and the docs/ of the area.

## Hunt

Read-only Explore subagents on Sonnet (`model: "sonnet"`), in parallel, one
area each, asking for suspected bugs with file:line, the input or sequence
that triggers each, and what goes wrong, in a compact table. Where bugs
hide, most harmful first:

- **Data**: files and databases written, saves, backups, caches, imports and
  exports: what is written on a crash, an error, a full disk, a second
  window, process or request holding the same thing; anything read as empty
  or success when it is damaged (errors must be reported, never
  success-shaped).
- **Concurrency**: work off the main thread, or an async request, whose
  result arrives after the screen, document or state changed; something
  waited on that is never sent; a lock held across a wait; tests that race
  their own background work.
- **Text and input**: byte, character and UTF-16 positions mixed;
  right-to-left and combining characters, emoji, CJK; empty input, the last
  element, very long input; time zones and dates.
- **Undo, history, migrations**: a step that cannot be undone whole, ids
  that do not survive, an old file or schema not brought up to date.
- **Security edges**: paths, URLs and input from outside trusted without
  checks; secrets in logs.
- **The docs**: code that does not do what docs/ or the README say it does.

Each suspicion is a lead, not a fact: check it in the code, then prove it
with a test that fails before the fix.

## Fix

- In waves: fixes whose files do not overlap run together, each with the
  project's implementer agent (`.claude/agents/`; else the general-purpose
  one) in its own worktree (`isolation: "worktree"`; check
  `git merge-base HEAD main` and, while clean, `git reset --hard main`
  before it works); a brief carries the bug, its trigger, the files and
  lines, the failing test to write first, what to leave alone, the checks,
  and that it does not commit.
- The smallest fix at the cause, not at the symptom; the test stays.
- Integrate each yourself: review the diff, run the linter and the touched
  packages' tests, coverage at the project's target; a fix that changes
  what the user sees updates the project's screenshots, if it has them, and
  you look at the pictures.
- Commit each with the project's fix prefix (`[fix]`, `fix:`…): what went
  wrong no longer does. Remove the bug from the roadmap's Bugs when it was
  there.
- A bug whose fix needs a choice the owner would make (what the user sees,
  stored data and formats, security) or a long piece of work: write it in
  the roadmap's Bugs ("found <date>", where, what goes wrong, its trigger)
  and, for a choice, in `TO-CONFIRM.md` (one entry; make the file if
  needed).
- A bug only a real window, real input methods, other programs or a real
  service shows goes in `VERIFICATION-TODO.md`, few.

## At the end

Run the whole checks (the CI command) and fix what fails; commit. Stop
every process you started. Push only if the rules or the owner say so.
Then a short report: the bugs fixed (with commits and their triggers),
those written in Bugs and why, the checks added to VERIFICATION-TODO.md,
and the areas not looked at.
