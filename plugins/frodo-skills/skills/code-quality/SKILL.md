---
name: code-quality
description: Reviews a project's code for quality — the same thing written twice, shared components not used, files and functions grown too big, dead code, names and comments that no longer say what the code does, the project's own conventions — then fixes what it finds with the same behaviour, checked and committed. Use only when the owner starts it.
argument-hint: "[a package, a group of packages, or a commit range; empty for the changes since the last run]"
disable-model-invocation: true
---

# Code quality, found and fixed

Scope: $ARGUMENTS. Empty: the commits since the last one this skill made
(`git log --grep "quality:"`), or the last 30 commits when there is none. A
package or a group takes its code; a commit range takes the files it
changed and the code beside them.

The owner may leave this run unattended: nothing waits for an answer.

## Start

- `git status`: leave changes that are not yours alone; never commit
  anyone else's.
- Read the project's rules (`AGENTS.md`, `CLAUDE.md`: their conventions
  above all), the README, docs/development (or what the project calls it),
  and the map of its packages if there is one.

## Look

Read-only Explore subagents on Sonnet (`model: "sonnet"`), in parallel, one
area each, asking for file:line facts and a compact table, not file dumps.
What to look for, most valuable first:

- **The same thing written twice.** Two screens or modules drawing or doing
  the same piece (a list row with its actions, a confirmation, a progress
  bar, a parser, a retry loop): one shared component or function that both
  call, in the place the project's layout says owns it. Near copies count:
  the same shape with other words or colours is one thing with parameters.
- **What the code says and does no longer agree**: doc comments, READMEs
  and docs/ describing what is not built or no longer so; stale "not yet",
  "TODO" or "does nothing" notes.
- **Too big**: a file holding several unrelated things, a function doing
  several things, an index or `mod`/`lib` file holding more than exports.
- **Dead code**: unused functions, variants, fields, exports and
  dependencies (the project's tools for it: knip, cargo-machete, ts-prune,
  vulture…).
- **The conventions**: whatever the rules set (colours and sizes from the
  design tokens, shared buttons and widgets, error handling, naming,
  spelling variety, tests finding things by name, not position).

Check each finding against the code before acting on it: a subagent's
report is a lead, not a fact.

## Fix

- In waves: fixes whose files do not overlap run together, each with the
  project's implementer agent (`.claude/agents/`; else the general-purpose
  one) in its own worktree (`isolation: "worktree"`; check
  `git merge-base HEAD main` and, while clean, `git reset --hard main`
  before it works); a brief carries the finding with its files and lines,
  what to leave alone, the checks, and that it does not commit.
- Same behaviour: a quality fix changes no behaviour and nothing the user
  sees, except a look made consistent; the tests stay green unchanged, or
  move with the code they test. Coverage stays at the project's target.
- Integrate each yourself: review the diff, run the linter and the touched
  packages' tests; a change of look updates the project's screenshots, if
  it has them, and you look at the pictures.
- Commit each with the project's prefix (refactor, remove, rename, docs,
  style…); the message says what was shared or removed. Put `quality:` in
  the body so the next run finds where this one stopped.
- A finding that would change what the user sees, stored data or a public
  interface is not fixed here: it goes in the roadmap (`ROADMAP.md`, else
  `TODO.md`: a bug in Bugs, or work in its milestone) and, if it is a
  choice the owner would make, in `TO-CONFIRM.md` (one entry).

## At the end

Run the whole checks (the CI command) and fix what fails; commit. Stop
every process you started. Push only if the rules or the owner say so.
Then a short report: what was shared, split, removed or corrected (with
commits), what was left for the roadmap and why, and the areas not looked
at.
