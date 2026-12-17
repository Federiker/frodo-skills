---
name: %%name%%-design-round
description: Designs and builds one %%title%% topic in a whole session; asks the owner questions in small batches until the design is clear, records the decisions in the docs and the slices in TODO.md, then builds slice by slice with checks and commits. Use only when the owner starts it for a topic.
argument-hint: "<topic, with any points already decided>"
disable-model-invocation: true
---

# A design round, then the build

Topic: $ARGUMENTS. If no topic is given, ask for it first.

## Before anything else

Read AGENTS.md and docs/, and search TODO.md and VERIFICATION-TODO.md for the
topic. Find every place the topic touches: its entries in TODO.md, its document under docs/, the READMEs of the packages and
crates involved, and the code itself. Read the open questions already
recorded. If the owner's message lists things already decided, do not ask
about them again, but do ask how to carry them out.

## The questions

- Ask with the interactive question tool: small batches, concrete options, a
  recommended one first, each option saying what it changes. Ask only what
  materially affects the work.
- Start with what is hardest to change later: stored data and formats, public
  interfaces, dependencies and their licences, privacy and network access,
  what the user sees, accessibility.
- Add the design points the owner did not list but the work needs.

## Record, then show the plan

- Write the decisions into the docs (a new document in docs/ if needed,
  listed in docs/README.md), dated and marked as the owner's.
- While the work is not built, its decisions live in its TODO.md item, dated;
  once built, the docs describe it with no decision history.
- Write the slices into TODO.md, in Bugs, Features, Maintenance or Release at
  the priority the owner gives (Medium otherwise), and show the slice order
  before building.

## Build, without stopping

- Commit each verified slice with its prefix (never push), give a one-line
  report and go straight on to the next. Stop only to ask when a new doubt or
  decision comes up, and carry on as soon as it is answered.
- Use subagents for independent slices (the `%%name%%-implementer` agent, in
  its own worktree when files could overlap); review and integrate their work
  and run the checks on the result.
- Tests come with the code; keep coverage at %%coverage%%% or more and run `mise run ci`
  (or at least every part the change touches, plus coverage) before each
  commit.
- Tick each slice when done and verified; when the whole item is done and
  documented, remove it from TODO.md.

## At the end

A short report: what was built (with commits), the decisions recorded and
where, what is left in TODO.md, and the checks added to VERIFICATION-TODO.md.
