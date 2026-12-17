import { type Script, replyTo } from "./script";
import { type ChatMessage, chunks, countTokens, eventStream, lastUserText } from "./text";

/** The part of an Anthropic Messages API request the fake reads. */
export interface MessagesRequest {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
}

/** POST /v1/messages: the scripted reply as one message, or streamed as the API streams it. */
export function messages(request: MessagesRequest, script: Script, id: string): Response {
  const prompt = lastUserText(request.messages);
  const reply = replyTo(script, prompt);
  const usage = { input_tokens: countTokens(prompt), output_tokens: countTokens(reply) };
  const message = {
    id,
    type: "message",
    role: "assistant",
    model: request.model,
    stop_reason: null,
    stop_sequence: null,
  };
  if (!request.stream) {
    return Response.json({ ...message, content: [{ type: "text", text: reply }], stop_reason: "end_turn", usage });
  }

  const event = (type: string, data: Record<string, unknown>) => ({ event: type, data: JSON.stringify({ type, ...data }) });
  return eventStream([
    event("message_start", { message: { ...message, content: [], usage: { ...usage, output_tokens: 0 } } }),
    event("content_block_start", { index: 0, content_block: { type: "text", text: "" } }),
    ...chunks(reply).map((text) => event("content_block_delta", { index: 0, delta: { type: "text_delta", text } })),
    event("content_block_stop", { index: 0 }),
    event("message_delta", {
      delta: { stop_reason: "end_turn", stop_sequence: null },
      usage: { output_tokens: usage.output_tokens },
    }),
    event("message_stop", {}),
  ]);
}
