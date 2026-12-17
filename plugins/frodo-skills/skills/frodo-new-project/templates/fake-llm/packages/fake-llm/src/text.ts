/** A chat message as both APIs send it: text, or a list of content parts. */
export interface ChatMessage {
  role: string;
  content: string | { type: string; text?: string }[] | null;
}

/** The text of the last user message, which the script answers. */
export function lastUserText(messages: ChatMessage[]): string {
  const message = messages.filter(({ role }) => role === "user").at(-1);
  if (!message?.content) return "";
  if (typeof message.content === "string") return message.content;
  return message.content
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("\n");
}

/** A rough token count (words), enough for usage figures that look real. */
export function countTokens(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** The reply in the pieces a stream sends: each word with the space before it. */
export function chunks(text: string): string[] {
  return text.match(/\s*\S+/g) ?? [text];
}

/** A server-sent events response from its events, in order. */
export function eventStream(events: { event?: string; data: string }[]): Response {
  const body = events.map(({ event, data }) => `${event ? `event: ${event}\n` : ""}data: ${data}\n\n`).join("");
  return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });
}
