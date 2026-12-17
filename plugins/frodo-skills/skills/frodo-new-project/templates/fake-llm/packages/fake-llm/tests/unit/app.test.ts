import { describe, expect, it } from "vitest";

import { createFakeLlm } from "../../src/app";
import { parseScript, replyTo } from "../../src/script";
import { lastUserText } from "../../src/text";

const base = "http://127.0.0.1:4010";
const post = (path: string, body: string) => new Request(`${base}${path}`, { method: "POST", body });

describe("the fake LLM", () => {
  it("answers the health check", async () => {
    const response = await createFakeLlm({ rules: [] }).handle(new Request(`${base}/health`));
    expect(await response.json()).toEqual({ ok: true });
  });

  it("lists and forgets what it received", async () => {
    const fake = createFakeLlm({ rules: [] });
    await fake.handle(post("/v1/messages", JSON.stringify({ model: "m", messages: [] })));
    expect(await (await fake.handle(new Request(`${base}/_fake/requests`))).json()).toHaveLength(1);
    await fake.handle(new Request(`${base}/_fake/requests`, { method: "DELETE" }));
    expect(fake.received).toEqual([]);
  });

  it("refuses a body that is not JSON, or not a chat request", async () => {
    const fake = createFakeLlm({ rules: [] });
    expect((await fake.handle(post("/v1/messages", "{"))).status).toBe(400);
    expect((await fake.handle(post("/v1/messages", JSON.stringify({ model: "m" })))).status).toBe(400);
  });

  it("answers anything else with 404", async () => {
    const fake = createFakeLlm({ rules: [] });
    expect((await fake.handle(new Request(`${base}/v1/models`))).status).toBe(404);
    expect((await fake.handle(post("/v1/embeddings", JSON.stringify({ model: "m", messages: [] })))).status).toBe(404);
  });
});

describe("scripts", () => {
  it("answers with the first matching rule, a rule without `when` matching anything", () => {
    const script = { rules: [{ when: "rain", reply: "Take an umbrella." }, { reply: "No idea." }] };
    expect(replyTo(script, "Will it rain?")).toBe("Take an umbrella.");
    expect(replyTo(script, "Hello")).toBe("No idea.");
  });

  it("reads a script from JSON, refusing a malformed one", () => {
    expect(parseScript({ rules: [{ when: "a", reply: "b" }, { reply: "c" }] })).toEqual({
      rules: [{ when: "a", reply: "b" }, { reply: "c" }],
    });
    expect(() => parseScript([])).toThrow("rules array");
    expect(() => parseScript({ rules: [{ when: "a" }] })).toThrow("Rule 0 needs a reply");
    expect(() => parseScript({ rules: [{ when: 1, reply: "b" }] })).toThrow("Rule 0's when");
  });

  it("answers the last user message, joining its text parts", () => {
    const parts = [
      { type: "text", text: "first" },
      { type: "image" },
      { type: "text", text: "second" },
    ];
    expect(lastUserText([{ role: "user", content: parts }])).toBe("first\nsecond");
    expect(lastUserText([{ role: "assistant", content: "hi" }])).toBe("");
  });
});
