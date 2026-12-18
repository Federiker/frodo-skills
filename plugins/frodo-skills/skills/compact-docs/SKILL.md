---
name: compact-docs
description: Compacts a project's documentation without losing facts — removes decision history and dated notes, makes documents, READMEs and research shorter and plainer, gives each fact one home, removes finished roadmap items (documenting them first), and fixes docs that disagree with the code. No product code. Use only when the owner asks for it.
argument-hint: "[a folder, a document or an area to focus on, optional]"
disable-model-invocation: true
---

# Compact the documentation

Focus: $ARGUMENTS (otherwise every tracked Markdown file; user guides are
checked for accuracy only).

Documentation only: no code, tests or fixes. The project's rules
(`AGENTS.md`, `CLAUDE.md`) apply.

## Survey

Measure first, with parallel Explore agents (one group of documents each):
words per document, and for each the passages that are

- **history:** "owner, <date>", "decided on", "was … until", "since
  <date>", superseded alternatives, before-and-after stories;
- **repeated:** the same fact in several documents, or a README repeating
  its feature document;
- **stale:** behaviour, paths, names, numbers or settings the code no
  longer has (checked against the code, with file:line);
- **verbose:** long sentences that can lose half their words, lists of
  obvious cases, detail a reader of that document never needs.

Show a table: document, words now, an estimate after, and the main cuts.

## Questions

One round: which documents to start with, how far to cut (keep what a
reader needs to use or change the code), whether research documents keep
their measurement tables (the default: keep them, cut only prose), and
anything stale whose fix is a decision.

## Rules

- **Facts stay; history goes.** A document says what is true now: no dated
  decision labels, rejected options, superseded designs or measures that
  only justified a past choice (git keeps them). Keep a reason only where a
  contributor needs it not to undo something. Dates stay only where the
  reader needs them (a pinned version, a measurement). Owner decisions for
  work not yet built stay in the roadmap.
- **Never lose:** storage and file formats, licences and credits, limits
  and known issues, open questions. Have each subagent's result reviewed
  for lost facts; list every deliberate removal in the report.
- **Numbered decisions** referenced from code comments ("decision 4"): ask
  once whether they become a short "why it is so" list or fold into the
  text, then fix every reference.
- **One home per fact.** Keep it in the most specific document (a feature
  document over a README, the format document for storage) and link to it
  from the others. Feature documents and user guides do not repeat each
  other: how-to lives in the guides, how it works in the feature documents.
- **Plain and short:** short sentences, no filler ("note that", "in order
  to", "it is worth mentioning"), lists only where order or scanning helps,
  the project's spelling variety. Keep headings other documents link to, or
  update every link.
- **The roadmap** (`ROADMAP.md`, else `TODO.md`): remove ticked items and
  items whose work the code and docs show is done (describe any
  undocumented part in its document first); merge duplicates; shorten the
  rest to what is left and the decisions it needs. Never drop an open
  decision or an unchecked item of `VERIFICATION-TODO.md` or
  `TO-CONFIRM.md`; ask when unsure whether something is done.
- **Stale facts:** fix the document to match the code. When the code looks
  wrong instead, note it in the roadmap and leave the document.
- **User guides** are user text: check them against the program and fix
  what is wrong, but do not cut them for length.
- Work document by document; each commit is a docs commit
  (`<area>: compacted`) with the words before → after. Run the project's
  spelling and link checks before each commit, if it has them.

## At the end

A table of documents with words before and after, the stale facts fixed,
what was noted in the roadmap, and what is left for another session.
