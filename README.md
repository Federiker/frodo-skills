# frodo-skills

Skills for [Claude Code](https://code.claude.com), as a plugin marketplace.

- **frodo-new-project**: scaffolds a new Bun, Rust, Tauri or egui project in an
  empty folder. It asks about the project, then generates the workspace, the
  tooling, tests, docs, the `.claude` setup and the local services, and checks
  that it all passes.

## Install

```sh
claude plugin marketplace add Federiker/frodo-skills
claude plugin install frodo-skills@frodo-skills
```

Or, inside Claude Code: `/plugin marketplace add Federiker/frodo-skills`, then
`/plugin install frodo-skills@frodo-skills`. Use the skill as
`/frodo-skills:frodo-new-project <what the project is>`, or just ask Claude to
start a new project.

To get new versions: `/plugin marketplace update frodo-skills`, then update
the plugin in `/plugin` (or turn on auto-update for this marketplace there).

## Layout

```
.claude-plugin/marketplace.json        the marketplace
plugins/frodo-skills/
  .claude-plugin/plugin.json           the plugin
  skills/frodo-new-project/            the skill: SKILL.md, questions, templates, scripts
```
