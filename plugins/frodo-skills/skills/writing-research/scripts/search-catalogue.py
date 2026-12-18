"""Search a .catalogue file (Catalogue's SQLite format) for books, read-only.

    python -I search-catalogue.py <file.catalogue> <word or phrase> [...]
    python -I search-catalogue.py <file.catalogue> --all

Each search term is looked for on its own, ignoring capitals and accents, in
the title, subtitle, original title, series, description, notes, creators,
tags, publisher and the box sets' parts; the books it finds are listed under
it, each once. --all lists every book. --kind film (or music, game, any)
searches other items instead of books. The file is opened read-only and never
changed. Standard library only, so it runs wherever Python 3 does.
"""

import argparse
import sqlite3
import sys
import unicodedata

CATG = 0x43415447  # application_id: "CATG"


def fold(text):
    if text is None:
        return ""
    decomposed = unicodedata.normalize("NFKD", str(text))
    return "".join(c for c in decomposed if not unicodedata.combining(c)).casefold()


QUERY = """
SELECT i.id, i.title, i.subtitle, i.year, i.language, i.status, i.format,
       (SELECT group_concat(name, '; ') FROM
          (SELECT name FROM creators WHERE item_id = i.id ORDER BY position)) AS people,
       (SELECT group_concat(t.name, ', ') FROM item_tags it JOIN tags t ON t.id = it.tag_id
          WHERE it.item_id = i.id) AS tags
FROM items i
WHERE ({kind}) AND ({match})
ORDER BY people, i.year, i.title
"""

MATCH = """
fold(i.title || ' ' || i.subtitle || ' ' || i.original_title || ' ' || i.series || ' ' ||
     i.publisher || ' ' || i.description || ' ' || i.notes) LIKE :term
OR EXISTS (SELECT 1 FROM creators c WHERE c.item_id = i.id AND fold(c.name) LIKE :term)
OR EXISTS (SELECT 1 FROM item_tags it JOIN tags t ON t.id = it.tag_id
           WHERE it.item_id = i.id AND fold(t.name) LIKE :term)
OR EXISTS (SELECT 1 FROM parts p WHERE p.item_id = i.id
           AND fold(p.title || ' ' || p.subtitle || ' ' || p.people) LIKE :term)
"""

STATUS = {"not_started": "", "in_progress": "reading", "done": "read", "abandoned": "abandoned"}


def line(row):
    _, title, subtitle, year, language, status, fmt, people, tags = row
    text = f"{people or '(no author)'}, *{title}*"
    if subtitle:
        text += f": {subtitle}"
    text += f" ({year})" if year else " (no year)"
    extra = [x for x in (language, STATUS.get(status, status), fmt, tags) if x]
    return text + (f"  [{' | '.join(extra)}]" if extra else "")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("file")
    parser.add_argument("terms", nargs="*")
    parser.add_argument("--all", action="store_true", help="list every item of the kind")
    parser.add_argument("--kind", default="book", choices=["book", "music", "film", "game", "any"])
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    if not args.terms and not args.all:
        parser.error("give search terms, or --all")

    path = args.file.replace("\\", "/")
    try:
        db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        app_id = db.execute("PRAGMA application_id").fetchone()[0]
    except sqlite3.Error as error:
        sys.exit(f"Cannot open {args.file} as a catalogue: {error}")
    if app_id != CATG:
        sys.exit(f"{args.file} is not a .catalogue file (application_id {app_id:#x}, not 0x43415447)")
    version = db.execute("PRAGMA user_version").fetchone()[0]
    db.create_function("fold", 1, fold, deterministic=True)

    kind = "1" if args.kind == "any" else "i.kind = :kind"
    has_parts = db.execute("SELECT 1 FROM sqlite_master WHERE name = 'parts'").fetchone()
    match = MATCH if has_parts else MATCH.rsplit("OR EXISTS (SELECT 1 FROM parts", 1)[0]

    print(f"Catalogue {args.file} (format version {version})")
    if args.all:
        rows = db.execute(QUERY.format(kind=kind, match="1"), {"kind": args.kind}).fetchall()
        print(f"\n## Every {args.kind} ({len(rows)})")
        for row in rows:
            print("- " + line(row))
        return
    for term in args.terms:
        params = {"kind": args.kind, "term": f"%{fold(term)}%"}
        rows = db.execute(QUERY.format(kind=kind, match=match), params).fetchall()
        print(f"\n## {term} ({len(rows)})")
        for row in rows:
            print("- " + line(row))


if __name__ == "__main__":
    main()
