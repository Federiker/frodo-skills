# %%scope%%/telemetry

Tracing, with [OpenTelemetry](https://opentelemetry.io/docs/languages/js/):

- `startTelemetry(serviceName)` in an entry point (`main.ts`) sends the
  process's spans to `OTEL_EXPORTER_OTLP_ENDPOINT` (`.env.example`): locally,
  the Jaeger that `bun run dev:start` runs, its interface at
  http://127.0.0.1:16686. Without the variable nothing is recorded.
- `withSpan(name, work, attributes)` records a piece of work: how long it took,
  its attributes, its error. Spans inside it become its children.

The tests record into memory, so they need no collector.
