import OpenAI from "openai";
import { describe, expect, it } from "vitest";

import { createFakeLlm } from "../../src/app";

// The official SDK talks to the fake, so its responses are the shapes real code parses.
function client() {
  const fake = createFakeLlm({ rules: [{ when: "weather", reply: "Sunny, all week." }] });
  return new OpenAI({
    apiKey: "fake",
    baseURL: "http://fake.test/v1",
    fetch: (input, init) => fake.handle(new Request(input, init)),
  });
}

const ask = (content: string) => ({ model: "gpt-fake", messages: [{ role: "user" as const, content }] });

describe("Chat Completions", () => {
  it("answers from the script", async () => {
    const completion = await client().chat.completions.create(ask("What is the weather?"));
    expect(completion.choices[0]?.message.content).toBe("Sunny, all week.");
    expect(completion.choices[0]?.finish_reason).toBe("stop");
    expect(completion.usage?.total_tokens).toBe(7);
  });

  it("streams the reply", async () => {
    const stream = await client().chat.completions.create({ ...ask("Any weather news?"), stream: true });
    const pieces: string[] = [];
    for await (const chunk of stream) pieces.push(chunk.choices[0]?.delta.content ?? "");
    expect(pieces.join("")).toBe("Sunny, all week.");
    expect(pieces.length).toBeGreaterThan(2);
  });
});
