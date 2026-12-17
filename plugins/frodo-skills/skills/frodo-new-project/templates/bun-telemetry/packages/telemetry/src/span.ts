import { type Attributes, SpanStatusCode, trace } from "@opentelemetry/api";

/**
 * Runs `work` inside a span named `name`: its duration, its attributes, and its error when it throws
 * (the error is then thrown on). Spans started inside it become its children.
 */
export async function withSpan<T>(name: string, work: () => T | Promise<T>, attributes: Attributes = {}): Promise<T> {
  return trace.getTracer("%%name%%").startActiveSpan(name, { attributes }, async (span) => {
    try {
      return await work();
    } catch (error) {
      span.recordException(error instanceof Error ? error : String(error));
      span.setStatus({ code: SpanStatusCode.ERROR, message: error instanceof Error ? error.message : String(error) });
      throw error;
    } finally {
      span.end();
    }
  });
}
