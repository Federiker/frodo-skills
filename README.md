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
```
