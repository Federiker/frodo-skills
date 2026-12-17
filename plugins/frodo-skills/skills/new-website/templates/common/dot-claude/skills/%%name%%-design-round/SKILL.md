---
name: %%name%%-design-round
description: Designs and builds one part of the %%title%% site in a whole session; asks the owner questions in small batches until the design is clear, records the decisions in the docs and the slices in TODO.md, then builds slice by slice with checks, pictures and commits. Use only when the owner starts it for a topic.
argument-hint: "<topic, with any points already decided>"
disable-model-invocation: true
---

# A design round, then the build

Topic: $ARGUMENTS. If no topic is given, ask for it first.

1. Read AGENTS.md, TODO.md, docs/ and every page, component and string the topic
   touches. Do not ask again about what is already decided.
2. Ask with the interactive question tool: small batches, concrete options, a
   recommended one first, each saying what it changes. Start with what is
   hardest to change later: addresses, languages, visitors' data, what is
   promised to them.
3. Write the decisions into the docs, dated and marked as the owner's, and the
   slices into TODO.md; show the slice order before building.
4. Build without stopping: tests with the code, pictures looked at (each
   scheme, wide and phone), `mise run ci` before each commit, one commit per
   verified slice with its prefix, never pushed. Stop only for a new decision.
5. Tick each slice when done and verified; when the whole item is done and
   documented, remove it from TODO.md.

At the end, a short report: what was built (with commits), the decisions
recorded and where, what is left in TODO.md.
