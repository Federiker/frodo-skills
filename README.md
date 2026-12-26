# frodo-skills

Skills for [Claude Code](https://code.claude.com), as a plugin marketplace.

- **new-project**: scaffolds a new Bun, Rust, Tauri or egui project in an
  empty folder. It asks about the project, then generates the workspace, the
  tooling, tests, docs, the `.claude` setup and the local services, and checks
  that it all passes.
- **new-website**: makes a standalone static website (Astro on Bun) about any
  subject, in an empty folder, in English or Italian. It asks about the site
  (subject, audience, colours, fonts, voice, languages, pages, hosting),
  offers a preview of its looks, then designs, builds and checks it.

For writing (fiction and non-fiction):

- **writing-plot**: plans or revises the plot of a novel, story, play,
  screenplay, comics script or children's book. It starts with rounds of
  questions about the story (what it is about, the protagonist's want and
  need, the antagonist, stakes, structure, the ending, the genre's own
  choices), then writes three real options built on researched facts, and
  chapter outlines.
- **writing-research**: research, bibliographies, fact checks and chapter
  plans for non-fiction. It can mark the books you own, from a `.catalogue`
  file (Catalogue's SQLite format): it asks for one each time, unless its
  path is saved in Claude's memory.

For working on a project (each started by you, as `/frodo-skills:<name>`;
they read the project's own rules, roadmap, checks and agents):

- **roadmap**: builds the next milestone of `ROADMAP.md` (or `TODO.md`):
  one round of questions, then every slice built, checked and committed,
  unattended.
- **design-round**: designs one topic with you in small batches of
  questions, records it in the roadmap, then builds it.
- **bugs**: hunts bugs, proves each with a failing test, fixes and commits.
- **code-quality**: finds duplicated, oversized, dead or stale code and
  fixes it with the same behaviour.
- **performance**: measures processor, memory, size and time, and fixes what
  costs most, with numbers before and after.
- **tech-research**: researches a library, format or service and writes
  the findings to `docs/research/` for you to decide.
- **compact-docs**: shortens the documentation without losing facts.
- **egui-verification**: gives an egui app on Windows tests that drive its
  real window through UI Automation (typing, drags, dialogues, the clipboard,
  other keyboards, screen readers, the cost at rest), with a recorded tour of
  the app, and fixes what they find. It brings its own helpers. The tests take
  the screen, the keyboard and the mouse while they run.

## Install

```sh
claude plugin marketplace add Federiker/frodo-skills
claude plugin install frodo-skills@frodo-skills
```

Or, inside Claude Code: `/plugin marketplace add Federiker/frodo-skills`, then
`/plugin install frodo-skills@frodo-skills`. Use the skills as
`/frodo-skills:new-project <what the project is>` and
`/frodo-skills:new-website <what the site is about>`, or just ask Claude to
start a new project or website.

To get new versions: `/plugin marketplace update frodo-skills`, then update
the plugin in `/plugin` (or turn on auto-update for this marketplace there).

## Layout

```
.claude-plugin/marketplace.json        the marketplace
plugins/frodo-skills/
  .claude-plugin/plugin.json           the plugin
  skills/new-project/                  a skill: SKILL.md, questions, templates, scripts
  skills/new-website/                  another, the same way
  skills/writing-plot/, writing-research/   the writing skills
  skills/roadmap/, design-round/, bugs/, code-quality/,
         performance/, tech-research/, compact-docs/   the project skills
  skills/egui-verification/            another: SKILL.md, LESSONS.md, templates
```
