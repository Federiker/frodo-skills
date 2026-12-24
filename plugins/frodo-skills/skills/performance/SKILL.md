---
name: performance
description: Measures a project's use of processor, memory, size and time — work redone needlessly, work blocking the interface or a request, memory that grows without bound, slow paths on large inputs, start-up, bundle and build sizes — fixes what costs most with the same behaviour, with measures before and after, and commits. Use only when the owner starts it.
argument-hint: "[a package, a screen or a task such as start-up, typing, scrolling, opening, searching, saving, a request; empty for the whole app]"
disable-model-invocation: true
---

# Speed, memory and size, measured and fixed

Scope: $ARGUMENTS. Empty: the app at rest and its commonest task on a large
input, then the code the last 30 commits changed.

The aim is a program sparing of processor and memory: nothing redrawn or
polled while nothing changes, work done once and kept rather than repeated,
long work off the interface's thread (or the request's path), memory
bounded, and small downloads.

The owner may leave this run unattended: nothing waits for an answer.

## Start

- `git status`: leave changes that are not yours alone; never commit
  anyone else's.
- Read the project's rules (`AGENTS.md`, `CLAUDE.md`, the README),
  docs/development (or what the project calls it), the docs/ of the area,
  and any measures already recorded (benchmarks, a performance document, a
  roadmap item).

## Look, then measure

Read-only Explore subagents on Sonnet (`model: "sonnet"`), in parallel, one
area each, asking for suspects with file:line and why they cost, in a
compact table:

- **Redrawing and polling**: repaints or re-renders with no change behind
  them, animations or timers that never stop, polling where an event would
  do.
- **Work repeated**: layout, parsing, sorting, formatting, cloning large
  values, reading storage or the network, done on every frame, render or
  request where it could be done once when its input changes and kept.
- **Blocking**: files, pictures, databases, network, heavy computation on
  the interface's thread or a request's hot path.
- **Memory**: caches with no bound or eviction, the same large data held
  twice, results kept for screens or sessions no longer there, resources
  never freed.
- **Large inputs**: paths that grow faster than they need to (quadratic
  loops, re-reading everything on one change, N+1 queries).
- **Size**: bundle and binary size, dependencies pulled in for little,
  assets not compressed, start-up work that could wait.

Measure each suspect before touching it, on a large input (build one in
`tmp/` if no fixture is that large), and keep the numbers: frames or
renders per second at rest and in use, time per task (the project's
benchmarks, or a timed ignored test), memory at peak and at rest, sizes. A
real-window or real-browser measure only briefly, never left running. A
suspect that measures cheap is left alone.

## Fix

- What costs most first. In waves: fixes whose files do not overlap run
  together, each with the project's implementer agent (`.claude/agents/`;
  else the general-purpose one) in its own worktree
  (`isolation: "worktree"`; check `git merge-base HEAD main` and, while
  clean, `git reset --hard main` before it works); a brief carries the
  suspect, its measure, the files and lines, the measure to repeat after,
  what to leave alone, the checks, and that it does not commit.
- Same behaviour: the tests stay green; a test pins what was won where one
  can (no repaint at rest, a cache's bound, work done once).
- Integrate each yourself: review the diff, measure again, run the linter
  and the touched packages' tests.
- Commit each with the project's performance prefix (`[perf]`, `perf:`…),
  the measures before and after in the message. Durable measures and what
  they mean go in the docs of the area.
- A fix that would change what the user sees, stored data or a public
  interface goes in the roadmap (`ROADMAP.md`, else `TODO.md`), and in
  `TO-CONFIRM.md` for a choice the owner would make; it is not done here.

## At the end

Run the whole checks (the CI command) and fix what fails; commit. Stop
every process you started. Push only if the rules or the owner say so.
Then a short report: what was measured, what was fixed with its numbers
before and after (with commits), what measured cheap and was left, and
what was left for the roadmap and why.
