---
name: roadmap
description: Builds a project's roadmap a milestone per run — open bugs first, then the current milestone's items — with one round of questions at the start for every open decision, then every slice built, checked and committed without stopping, so the run can go on unattended (overnight). Use only when the owner starts it.
argument-hint: "[a milestone or an item; empty for the next]"
disable-model-invocation: true
---

# The next milestone of the roadmap

Take: $ARGUMENTS. When empty: the roadmap's open bugs, then the first
milestone that still has items. A milestone's number or name, or an item's
name, takes that one instead.

The owner may leave this run unattended (overnight): after the questions at
the start, nothing waits for an answer.

## The project's files

Find them before anything else, and use these names for them below:

- **The roadmap:** `ROADMAP.md`, else `TODO.md` (milestones, items, a Bugs
  section). If there is none, say so and stop: this skill builds a roadmap,
  it does not write one (the design-round skill can).
- **The rules:** `AGENTS.md` and `CLAUDE.md` (conventions, checks, commit
  messages), the README, and `docs/` (its index, the documents of each area).
- **The checks:** the commands the rules or the README name (`mise run ci`,
  `bun run check`, `cargo nextest`, `just test`…), coverage targets,
  dependency and licence checks (`cargo deny`, a licence list), screenshot
  commands. Use what the project has; invent none.
- **Two side files**, made when first needed: `VERIFICATION-TODO.md` (what
  only a person can check: a real window, other programs, a real service),
  and `TO-CONFIRM.md` (choices made in a run that the owner should confirm).
- **An implementer agent** in `.claude/agents/`, if the project has one;
  otherwise the general-purpose agent.

## Start

- `git status` and `git log --oneline -10`: commit approved, uncommitted
  work of this session first; never anyone else's. Leave changes that are
  not yours alone.
- Read the rules, the roadmap (its rules at the top, Bugs, the milestone)
  and the docs index.

## Survey

For each bug and item: its documents under docs/ (the storage format if it
stores anything, the import and export documents if it brings anything in
or out), the READMEs of the packages or crates it fills, the code they use,
and any earlier version or reference the item names. Broad surveys go to
read-only Explore subagents on Sonnet (`model: "sonnet"`), in parallel,
asking for file:line facts and a compact table, not file dumps. Note what
each item needs that is hard to change later: stored data, public
interfaces, a dependency that shapes the design or whose licence the project
does not allow, network and privacy, what the user sees and where, keyboard
shortcuts, accessibility.

## One round of questions

- Every open decision of the milestone, asked now: after this round the run
  does not stop to ask. At most four questions a call, as few calls as the
  milestone allows; concrete options, the recommended one first, each saying
  what it changes; previews (ASCII mock-ups) for visual choices. A
  dependency whose licence the project allows needs no question.
- An item whose design is wide open gets its whole design round now, as the
  design-round skill asks it.
- Decide the rest by the conventions and the docs, and say so in the plan.
- An owner who says they are leaving: decide what is left as below and go on.

## Record and plan

- Write each decision into its item, dated and marked as the owner's; split
  each item into slices; put work found in the survey into the milestone.
  Commit with the project's docs prefix.
- Show the slice order in one short message, saying which slices run in
  parallel, and start at once.

## Build, without stopping

- Bugs first, then the items in order. Waves: slices whose files do not
  overlap run together, each with the implementer agent in its own worktree
  (`isolation: "worktree"`); slices sharing files wait. A new worktree may
  start from an old base: check `git merge-base HEAD <branch>` and, while it
  is clean, `git reset --hard <branch>` before it works.
- Each brief is the agent's only context besides the rules: the decisions
  verbatim, the survey's files and lines, what to leave alone (the roadmap,
  docs/, other agents' areas), the checks to run, and that it does not
  commit.
- Integrate each finished slice yourself: bring its changes in, resolve
  conflicts, review the diff, run the checks it touches (lint, its tests,
  coverage at the project's target), and fix what is off. A slice that
  changes what the user sees updates the project's screenshots, if it has
  them, and you look at the pictures (light and dark, if it has both).
- Commit each verified slice with its prefix (the rules' commit messages),
  tick it, report it in a line and go on. When an item is built, describe
  it in its document under docs/ (no decision history) and remove it from
  the roadmap.
- A new doubt during the build: take the choice that is easiest to change
  later and agrees with the docs, and go on. A choice the owner would want
  to make (what the user sees or does, stored data and formats, security and
  privacy, a new dependency) goes into the item as "decided in the run, to
  confirm (<date>)" and into TO-CONFIRM.md (one entry); a technical one is
  written in its item or its document alone. A slice adds a few entries at
  most. A dependency must pass the project's licence check; one it refuses
  is left out and noted in the item for the owner. When a choice would fix
  stored data or a public interface for good, leave the item with its
  reason in the roadmap and go on with the next one that does not need it.
- A bug found on the way: fix it in its slice when it is in the way,
  otherwise add it to Bugs for the next run.
- Add to VERIFICATION-TODO.md only what no test reaches, and few checks.
- Stop every process you started. Push only if the rules or the owner say
  so; agents never push.

## At the end

Run the whole checks (the CI command) and fix what fails; commit. Then a
short report: the bugs and items built (with commits), the decisions
recorded and the ones to confirm, anything left in the milestone and why,
the checks added to VERIFICATION-TODO.md, and the next milestone.

Before the next milestone starts, when TO-CONFIRM.md has entries, go
through it with the owner: for each entry, a plain summary of what was
chosen, what it means for the user, with an example, and the other way it
could go; then ask, in rounds of questions, the recommended answer first.
Record each answer as the owner's decision in its item (or in the docs, if
it is built), remove the entries answered, and commit.
