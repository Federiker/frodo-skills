---
name: tech-research
description: Researches a library, engine, file format, service or approach for a software project (what exists, licences, maintenance, quality and speed measured on real samples, how it would fit), and writes the findings to docs/research/ for the owner to decide. No product code. Use only when the owner asks for research.
argument-hint: "<the question or topic to research>"
disable-model-invocation: true
---

# Research a technical question

Question: $ARGUMENTS. If none is given, ask for it first.

Read the project's rules (`AGENTS.md`, `CLAUDE.md`, the README), the
documents of the area involved, and the existing `docs/research/` documents
(follow their shape; do not redo research that is still current).

## Steps

- **Questions:** what matters for the decision: languages and platforms,
  the licences acceptable for this project (is it paid or closed? then GPL,
  share-alike, non-commercial and credit terms matter), offline or network,
  size limits, speed against quality, scope. Ask the owner only what the
  docs do not say.
- **Candidates:** web sources with dates: versions, releases, maintenance,
  licences of the code *and* of data or model weights, what they bundle,
  how they build on the project's platforms and from its languages.
  Parallel subagents on Sonnet for independent candidates, each bringing
  facts with sources.
- **Measure:** download into `tmp/<topic>/` (never the repository, never
  the owner's data, nothing secret) and try invented or public-domain
  samples: speed (machine named), quality, size, memory. Keep the scripts in
  `tmp/` and say how to rerun them. Downloads are untrusted: run their code
  only when that is the point, never from inside their folder.
- **Licences:** read the licence files, not only metadata; note transitive
  dependencies that matter and any credit or source offer needed.
- **Write** `docs/research/<topic>.md` (listed in the docs index, if there
  is one): the question, a table of candidates (version and date, licence,
  size, results, notes), what was left out and why, a recommendation with
  trade-offs, and the owner's open questions. Dated facts with sources; no
  marketing claims.
- Stop helper processes; commit with the project's docs prefix after its
  spelling and link checks, if it has them.

## At the end

The recommendation in two sentences, the decisions needed (as questions
with options), and where the document is.
