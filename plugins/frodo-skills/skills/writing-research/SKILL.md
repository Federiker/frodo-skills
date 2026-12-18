---
name: writing-research
description: Research for a writing project — facts checked online, a bibliography or reading list, fact checks of a draft or outline, and chapter plans for a non-fiction book — optionally marking the books the writer owns, from a .catalogue file of their books. Use when the writer asks for research, sources, a bibliography, a reading list, a fact check, or a chapter plan for non-fiction; also called by writing-plot for the real ground of a story.
argument-hint: "<the book, chapter or topic to research>"
---

# Research for a writing project

The request: $ARGUMENTS. If it is empty, ask what to research (one plain
question) and wait.

Write to the writer in the language they write to you in. The documents go
in the language they ask for, else the book's.

## 1. Context

- If the writing folder or the project has a `CLAUDE.md`, `AGENTS.md` or a
  notes file listing the writer's projects, read it: projects, links to
  existing plans, working order, target lengths.
- Read what the writer pasted or attached (an outline, a draft chapter, a
  list of sources). Keep what they have fixed.
- Revising an existing document: read it first; they may have edited it.

## 2. The writer's books (optional, asked each time)

A bibliography is better when it says which books the writer already owns.
That needs a catalogue of their books: a `.catalogue` file (below).

- **Look in memory first** for a catalogue saved for this purpose (a path
  to a `.catalogue` file, and on which computer). If there is one, use it
  and say so in one line ("Using your catalogue at …").
- **Otherwise ask**, once, as one question: do they want the sources checked
  against a catalogue of their books? Options: a path to a `.catalogue` file
  (or the file attached, in a chat), or no catalogue this time.
- After a catalogue is used for the first time, offer to remember its path
  in memory, so it is not asked again. Save it only on their yes.
- With no catalogue, go on with the web only, and leave out the ★ groups.
- Also read reading lists the project folder holds (a list of owned and
  to-buy books, a board export): treat each entry as owned or wanted, as
  the list says.

**The access rule.** When a catalogue was given but cannot be opened, or
when you cannot search online, say so and stop. Never guess what the writer
owns or what a source says.

### The .catalogue file

A `.catalogue` file is a SQLite 3 database made by Catalogue, a desktop app
for book, music, film and game collections: `PRAGMA application_id` is
`0x43415447` ("CATG"), `user_version` is the format's version. Open it
**read-only, never change it** (it is often in a synced folder).

Search it with this skill's script (Python 3, standard library only; in a
chat, run it with the code tool on the attached file):

```sh
python -I "<this skill's folder>/scripts/search-catalogue.py" "<file.catalogue>" "<term>" "<term>" ...
python -I "<this skill's folder>/scripts/search-catalogue.py" "<file.catalogue>" --all
```

Each term is searched on its own, ignoring capitals and accents, in titles,
subtitles, original titles, series, publishers, descriptions, notes,
creators, tags and a box set's parts. `--kind film` (or `music`, `game`,
`any`) searches other items; documentaries and films can be sources too.

Use **several terms per topic**: places, people, events, periods, synonyms,
and the words in every language the writer reads (Italian *storia*,
*medioevo* beside English *history*, *medieval*). Search a word's stem
(`medioev`) to find its forms.

If Python is not there, query it by hand (`sqlite3 "file:<path>?mode=ro"`):
table `items` (`kind` `book`, `title`, `subtitle`, `original_title`,
`year`, `language`, `description`, `notes`, `status`: `done` means read),
`creators` (`item_id`, `position`, `name`, `role`), `tags` (`id`,
`parent_id`, `name`) through `item_tags` (`item_id`, `tag_id`), and `parts`
for a box set's volumes. Unknown text is `''`, unknown numbers NULL.

Mark every owned book **★**. A book read (`status` `done`) can be marked so
too, when it helps ("★ read").

## 3. The web

- Look up anything that may have changed or that you are not sure of:
  authors, publication years, editions and translations, prizes, current
  contests and their rules.
- Check the lesser-known books: the author's spelling, the exact title, the
  year. Use publishers' sites, national library catalogues (the Library of
  Congress, the British Library, OPAC SBN for Italy, WorldCat), Publishers
  Weekly or Kirkus.
- Prefer primary and official sources. If a site refuses you, do not route
  around it: use another source.
- Give links for what you checked, and say plainly what you did not.

## 4. Bibliography

- `Author, *Title* (year)`, with a short note on why it matters for this
  chapter or book.
- Titles stay in their own language, even when the document is in another.
- **Grouped** (leave out empty groups, and the ★ groups with no catalogue):
  1. primary sources owned ★;
  2. secondary books owned ★;
  3. already on the writer's to-buy or wish list;
  4. suggestions, by part or chapter;
  5. links checked online.
- **Correct the writer's notes** kindly (a misspelt author, a wrong date or
  attribution), with the right fact and its source.

## 5. Chapter plans for non-fiction

- Start with the book's arc, from its first date to its last, and **three
  structures**: chronological (usually the one to recommend), thematic, and
  narrative (one journey, place or person per chapter). Add a hybrid if it
  helps.
- **Correct the outline** kindly, by date and order, with the right facts.
- Write the index: parts and chapters, each with one or two lines of content
  and its key sources (★ for owned).
- Add a section of **topics not in the outline**.
- **Use the primary sources:** suggest boxes of first-hand voices (letters,
  diaries, reports), with passages the writer translates or quotes.
- **Lengths:** chapters of 5,000–8,000 words; a volume of 120–180k words;
  suggest two volumes if the material is uneven. For Italian publishers,
  count *battute*: 1 cartella = 1,800 battute, about 6 battute a word.

## 6. Research for fiction

Find the real facts a plot leans on (period details, technology, places,
real events and dates) and hand them to the plot plan (writing-plot). Mark
invented elements *(invented)*.

## 7. Delivery

- Write the result as a document: a Claude Doc when the docs tools are
  there (the doc's skeleton first, then one section per call, so the writer
  watches it fill), otherwise a Markdown file in the project's folder
  (`research/<topic>.md`, or where its notes live). Or update the existing
  plan, when that is what was asked.
- In the reply: a short summary, the link or path, and a Sources list with
  links.
- Mention overlaps with the writer's other projects (from the notes file or
  memory): reading for one book can feed another.
