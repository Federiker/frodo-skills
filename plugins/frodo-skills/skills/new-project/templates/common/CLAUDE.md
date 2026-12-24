@AGENTS.md

Claude-specific additions only; the shared guidance is in AGENTS.md. The
owner's session-long workflows are the `/%%name%%-*` skills in `.claude/skills/`,
and the `%%name%%-implementer` agent takes focused slices.

Subagents on simple tasks run on Sonnet (`model: "sonnet"`, as the
implementer does): reading or searching widely, a focused slice, running and
reading the checks. Design, decisions and the review of their work stay on
the session's model.
