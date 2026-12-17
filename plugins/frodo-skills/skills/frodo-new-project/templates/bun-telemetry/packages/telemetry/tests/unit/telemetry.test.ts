import { context, SpanStatusCode, trace } from "@opentelemetry/api";
import { InMemorySpanExporter } from "@opentelemetry/sdk-trace";
import { afterEach, describe, expect, it } from "vitest";

import { withSpan } from "../../src/span";
import { startTelemetry, type Telemetry } from "../../src/telemetry";

let telemetry: Telemetry | undefined;

afterEach(async () => {
  await telemetry?.shutdown();
  telemetry = undefined;
  trace.disable();
  context.disable();
});

/** Telemetry recording into memory, and a way to read what it recorded (shutting down would clear it). */
function record() {
  const exporter = new InMemorySpanExporter();
  const recording = startTelemetry("tests", { exporter });
  telemetry = recording;
  return async () => {
    await recording.flush();
    return exporter.getFinishedSpans();
  };
}

describe("withSpan", () => {
  it("records the work as a span, with its children", async () => {
    const spans = record();
    const answer = await withSpan("outer", () => withSpan("inner", () => 42), { "answer.kind": "test" });
    expect(answer).toBe(42);
    const [inner, outer] = await spans();
    expect(outer?.name).toBe("outer");
    expect(outer?.attributes).toEqual({ "answer.kind": "test" });
    expect(inner?.parentSpanContext?.spanId).toBe(outer?.spanContext().spanId);
  });

  it("records an error, and throws it on", async () => {
    const spans = record();
    await expect(
      withSpan("failing", () => {
        throw new Error("No luck.");
      }),
    ).rejects.toThrow("No luck.");
    const [span] = await spans();
    expect(span?.status).toEqual({ code: SpanStatusCode.ERROR, message: "No luck." });
    expect(span?.events.map(({ name }) => name)).toEqual(["exception"]);
  });

  it("does the work without recording when telemetry is off", async () => {
    telemetry = startTelemetry("tests", { endpoint: "" });
    expect(await withSpan("unrecorded", () => "done")).toBe("done");
    await telemetry.flush();
  });
});

describe("startTelemetry", () => {
  it("exports to an OTLP endpoint when given one", async () => {
    telemetry = startTelemetry("tests", { endpoint: "http://127.0.0.1:1" });
    expect(trace.getTracer("tests").startSpan("probe").isRecording()).toBe(true);
  });
});
