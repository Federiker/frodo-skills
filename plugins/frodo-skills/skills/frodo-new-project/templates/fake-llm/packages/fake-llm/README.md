# %%scope%%/fake-llm

A fake model API for local development and tests: no keys, no cost, the same
answer every time. It speaks Anthropic's Messages API (`POST /v1/messages`)
and OpenAI's Chat Completions (`POST /v1/chat/completions`), streamed or not,
and answers from a script: the first rule whose `when` appears in the last
user message, else an echo of the prompt.

- pm2 runs it on http://127.0.0.1:4010 (`bun run dev:start`), answering from
  [mocks/llm.json](../../mocks/llm.json).
- Point the code under test at it with the SDK's base URL option, from
  `FAKE_LLM_URL` (`.env.example`): `new Anthropic({ baseURL: FAKE_LLM_URL })`,
  `new OpenAI({ baseURL: FAKE_LLM_URL + "/v1" })`. The variable is the
  project's own, never `ANTHROPIC_BASE_URL`: mise loads `.env` into every
  shell in this folder, and tools such as Claude Code read that one.
- In tests, skip the server: `createFakeLlm(script)` gives a `handle(request)`
  to pass as the SDK's `fetch`, and `received` lists what the code sent.
- `GET /_fake/requests` lists the requests it received, `DELETE` forgets them.

Tool use, images and the other APIs are not faked; add them here when the
project needs them.
