import { context, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor, type SpanExporter, TracerProvider } from "@opentelemetry/sdk-trace";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";

export interface TelemetryOptions {
  /** Where to send the spans, over OTLP/HTTP: OTEL_EXPORTER_OTLP_ENDPOINT by default. */
  endpoint?: string | undefined;
  /** Sends the spans here instead (tests use an in-memory exporter). */
  exporter?: SpanExporter;
}

export interface Telemetry {
  /** Sends the spans waiting so far. */
  flush(): Promise<void>;
  /** Sends the spans still waiting and stops; call it before the process exits. */
  shutdown(): Promise<void>;
}

/**
 * Starts tracing for this process: its spans (see `withSpan`) go to the OTLP endpoint, which locally
 * is the Jaeger that `bun run dev:start` runs (traces at http://127.0.0.1:16686). With no endpoint,
 * nothing is recorded and `withSpan` costs next to nothing.
 */
export function startTelemetry(serviceName: string, options: TelemetryOptions = {}): Telemetry {
  const endpoint = options.endpoint ?? process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
  if (!endpoint && !options.exporter) return { flush: async () => {}, shutdown: async () => {} };

  const exporter = options.exporter ?? new OTLPTraceExporter({ url: `${endpoint}/v1/traces` });
  const provider = new TracerProvider({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: serviceName }),
    spanProcessors: [new BatchSpanProcessor({ exporter })],
  });
  // Spans started inside another one (across awaits) become its children.
  context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
  trace.setGlobalTracerProvider(provider);
  return { flush: () => provider.forceFlush(), shutdown: () => provider.shutdown() };
}
