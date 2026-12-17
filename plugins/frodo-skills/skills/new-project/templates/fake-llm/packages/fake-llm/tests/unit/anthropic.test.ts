import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";

import { createFakeLlm } from "../../src/app";

// The official SDK talks to the fake, so its responses are the shapes real code parses.
function client() {
  const fake = createFakeLlm({ rules: [{ when: "weather", reply: "Sunny, all week." }] });
  const anthropic = new Anthropic({
    apiKey: "fake",
    baseURL: "http://fake.test",
    fetch: (input, init) => fake.handle(new Request(input, init)),
  });
  return { fake, anthropic };
}

const ask = (text: string) => ({
  model: "claude-fake",
  max_tokens: 100,
  messages: [{ role: "user" as const, content: text }],
});

describe("the Messages API", () => {
  it("answers from the script", async () => {
    const { anthropic } = client();
    const message = await anthropic.messages.create(ask("What is the weather?"));
    expect(message.content).toEqual([{ type: "text", text: "Sunny, all week." }]);
    expect(message.stop_reason).toBe("end_turn");
    expect(message.usage.output_tokens).toBe(3);
  });

  it("echoes a prompt no rule matches", async () => {
    const { anthropic } = client();
    const message = await anthropic.messages.create(ask("Hello"));
    expect(message.content).toEqual([{ type: "text", text: "Echo: Hello" }]);
  });

  it("streams the reply", async () => {
    const { anthropic } = client();
    const stream = anthropic.messages.stream(ask("Any weather news?"));
    const pieces: string[] = [];
    stream.on("text", (text) => pieces.push(text));
    const message = await stream.finalMessage();
    expect(pieces.join("")).toBe("Sunny, all week.");
    expect(pieces.length).toBeGreaterThan(1);
    expect(message.content).toEqual([{ type: "text", text: "Sunny, all week." }]);
  });

  it("records what it was sent", async () => {
    const { anthropic, fake } = client();
    await anthropic.messages.create(ask("Hello"));
    expect(fake.received).toEqual([{ path: "/v1/messages", body: expect.objectContaining(ask("Hello")) }]);
  });
});
