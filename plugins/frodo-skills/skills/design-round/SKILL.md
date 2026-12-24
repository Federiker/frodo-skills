---
name: design-round
description: Designs and builds one topic of a project in a whole session, out of the roadmap's order when need be; asks the owner questions in small batches until the design is clear, records the decisions and the slices in the roadmap, then builds slice by slice with checks and commits. Use only when the owner starts it for a topic.
argument-hint: "<topic, with any points already decided>"
disable-model-invocation: true
---

# A design round, then the build

Topic: $ARGUMENTS. If no topic is given, ask for it first.

## Before anything else

Read the project's rules (`AGENTS.md`, `CLAUDE.md`, the README) and its
docs/ index. The roadmap is `ROADMAP.md`, else `TODO.md`; make
`ROADMAP.md` if there is neither. Search the roadmap and
`VERIFICATION-TODO.md` for the topic. Find every place the topic touches:
its roadmap item, its document under docs/, the READMEs of the packages or
crates involved, any earlier version or reference it names, and the code
itself. Read the open questions already recorded. If the owner's message
lists things already decided, do not ask about them again, but do ask how
to carry them out.

## The questions

- Ask with the interactive question tool: small batches, concrete options,
  a recommended one first, each option saying what it changes; ASCII
  previews for visual choices. Ask only what materially affects the work.
- Start with what is hardest to change later: stored data and formats,
  public interfaces, privacy and network access, what the user sees,
  accessibility. A dependency is a question only when it shapes the design
  or its licence is not one the project allows; the rest are added without
  asking.
- Add the design points the owner did not list but the work needs.

## Record, then show the plan

- Write the decisions into the docs (a new document in docs/ if needed,
  listed in its index), dated and marked as the owner's.
- While the work is not built, its decisions live in its roadmap item,
  dated; once built, the docs describe it with no decision history.
- Write the slices into its roadmap item (a new item goes into the
  milestone whose code and screens it uses, a bug into Bugs), and show the
  slice order before building.

## Build, without stopping

- Commit each verified slice with its prefix (the rules' commit messages),
  give a one-line report and go straight on to the next. Stop only to ask
  when a new doubt or decision comes up, and carry on as soon as it is
  answered.
- Use subagents for independent slices, on Sonnet (the project's
  implementer agent in `.claude/agents/` if it has one, else the
  general-purpose one; in its own worktree when files could overlap);
  review and integrate their work and run the checks on the result.
- Tests come with the code; keep coverage at the project's target and run
  the project's checks (or at least every part the change touches, plus
  coverage) before each commit. A change the user sees updates the
  project's screenshots, if it has them, and you look at them.
- Tick each slice when done and verified; when the whole item is done and
  documented, remove it from the roadmap.
- Add to `VERIFICATION-TODO.md` only what no test reaches, and few checks.
- Push only if the rules or the owner say so.

## At the end

A short report: what was built (with commits), the decisions recorded and
where, what is left in the roadmap, and the checks added to
VERIFICATION-TODO.md.
