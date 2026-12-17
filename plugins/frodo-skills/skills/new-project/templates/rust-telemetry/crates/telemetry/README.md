# %%snake%%_telemetry

Logs and traces for the binaries, with [tracing](https://docs.rs/tracing) and
[OpenTelemetry](https://opentelemetry.io/docs/languages/rust/): in `main`,

```rust
let _telemetry = %%snake%%_telemetry::init(&%%snake%%_telemetry::Config::from_env("%%name%%"))?;
```

Logs go to stderr, filtered by `RUST_LOG`. With
`OTEL_EXPORTER_OTLP_ENDPOINT` set (`.env.example`: the local Jaeger that
`bun run dev:start` runs), `tracing` spans (`#[tracing::instrument]`,
`info_span!`) are exported as traces, shown at http://127.0.0.1:16686.
