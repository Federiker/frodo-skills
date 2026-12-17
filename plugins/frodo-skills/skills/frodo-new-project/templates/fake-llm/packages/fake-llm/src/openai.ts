import { type Script, replyTo } from "./script";
import { type ChatMessage, chunks, countTokens, eventStream, lastUserText } from "./text";

/** The part of an OpenAI Chat Completions request the fake reads. */
export interface ChatCompletionsRequest {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
}

/** POST /v1/chat/completions: the scripted reply as one completion, or streamed in chunks. */
export function chatCompletions(request: ChatCompletionsRequest, script: Script, id: string, created: number): Response {
  const prompt = lastUserText(request.messages);
  const reply = replyTo(script, prompt);
  const promptTokens = countTokens(prompt);
  const completionTokens = countTokens(reply);
  const base = { id, created, model: request.model };
  if (!request.stream) {
    return Response.json({
      ...base,
      object: "chat.completion",
      choices: [{ index: 0, message: { role: "assistant", content: reply }, finish_reason: "stop" }],
      usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: promptTokens + completionTokens },
    });
  }

  const chunk = (delta: Record<string, string>, finishReason: string | null) => ({
    data: JSON.stringify({
      ...base,
      object: "chat.completion.chunk",
      choices: [{ index: 0, delta, finish_reason: finishReason }],
    }),
  });
  return eventStream([
    chunk({ role: "assistant", content: "" }, null),
    ...chunks(reply).map((content) => chunk({ content }, null)),
    chunk({}, "stop"),
    { data: "[DONE]" },
  ]);
}
