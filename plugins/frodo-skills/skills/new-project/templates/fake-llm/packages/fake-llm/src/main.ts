// The fake model API's entry point, run by pm2 (ecosystem.config.cjs): only wiring, so the behaviour
// lives (and is tested) in app.ts. It answers from mocks/llm.json (FAKE_LLM_SCRIPT for another file)
// on http://127.0.0.1:<FAKE_LLM_PORT>; point the code under test at FAKE_LLM_URL (.env.example).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { createFakeLlm } from "./app";
import { parseScript } from "./script";

const root = join(import.meta.dir, "..", "..", "..");
const scriptPath = resolve(root, process.env.FAKE_LLM_SCRIPT ?? "mocks/llm.json");
const fake = createFakeLlm(parseScript(JSON.parse(readFileSync(scriptPath, "utf8"))));

const port = Number(process.env.FAKE_LLM_PORT) || 4010;
const server = Bun.serve({ port, hostname: "127.0.0.1", fetch: fake.handle });
console.log(`Fake LLM API on ${server.url} (script ${scriptPath})`);
