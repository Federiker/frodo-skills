import { type MessagesRequest, messages } from "./anthropic";
import { type ChatCompletionsRequest, chatCompletions } from "./openai";
import type { Script } from "./script";

/** A request the fake received, kept so tests can check what the code under test sent. */
export interface Recorded {
  path: string;
  body: unknown;
}

export interface FakeLlm {
  /** Answers one request; standard Request and Response only, so tests need no running server. */
  handle(request: Request): Promise<Response>;
  /** The model requests received so far, oldest first. */
  readonly received: Recorded[];
}

/**
 * A fake model API for local development and tests: Anthropic's Messages API (`POST /v1/messages`)
 * and OpenAI's Chat Completions (`POST /v1/chat/completions`), streamed or not, answering from a
 * script. `GET /_fake/requests` lists what it received and `DELETE /_fake/requests` forgets it.
 */
export function createFakeLlm(script: Script): FakeLlm {
  const received: Recorded[] = [];
  let count = 0;
  const nextId = (prefix: string) => `${prefix}${String(++count).padStart(6, "0")}`;

  async function handle(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" && pathname === "/health") return Response.json({ ok: true });
    if (pathname === "/_fake/requests") {
      if (request.method === "DELETE") received.length = 0;
      return Response.json(received);
    }
    if (request.method !== "POST") return notFound();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: { type: "invalid_request_error", message: "The body is not JSON." } }, { status: 400 });
    }
    if (!isChatRequest(body)) {
      return Response.json(
        { error: { type: "invalid_request_error", message: "A model and a messages array are needed." } },
        { status: 400 },
      );
    }

    if (pathname === "/v1/messages") {
      received.push({ path: pathname, body });
      return messages(body as MessagesRequest, script, nextId("msg_fake_"));
    }
    if (pathname === "/v1/chat/completions") {
      received.push({ path: pathname, body });
      return chatCompletions(body as ChatCompletionsRequest, script, nextId("chatcmpl-fake-"), Math.floor(Date.now() / 1000));
    }
    return notFound();
  }

  return { handle, received };
}

function isChatRequest(body: unknown): body is { model: string; messages: unknown[] } {
  if (typeof body !== "object" || body === null) return false;
  const { model, messages: list } = body as Record<string, unknown>;
  return typeof model === "string" && Array.isArray(list);
}

function notFound(): Response {
  return Response.json({ error: { type: "not_found_error", message: "Not found." } }, { status: 404 });
}
