use opentelemetry::trace::TracerProvider as _;
use opentelemetry_otlp::{SpanExporter, WithExportConfig};
use opentelemetry_sdk::{Resource, trace::SdkTracerProvider};
use tracing_subscriber::{EnvFilter, layer::SubscriberExt, util::SubscriberInitExt};

/// Why telemetry could not start.
pub type Error = Box<dyn std::error::Error + Send + Sync>;

/// What to record and where to send it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Config {
    /// The service's name in the traces, e.g. `%%name%%-mcp`.
    pub service_name: String,
    /// The OTLP/HTTP endpoint, e.g. the local Jaeger's `http://127.0.0.1:4318`; `None` keeps the
    /// logs on stderr only.
    pub endpoint: Option<String>,
    /// Which events to keep, in `RUST_LOG`'s syntax, e.g. `info` or `%%snake%%_core=debug,info`.
    pub filter: String,
}

impl Config {
    /// The configuration from the environment: `OTEL_EXPORTER_OTLP_ENDPOINT` and `RUST_LOG`
    /// (default `info`), as `.env.example` sets them.
    #[must_use]
    pub fn from_env(service_name: &str) -> Self {
        Self {
            service_name: service_name.to_owned(),
            endpoint: std::env::var("OTEL_EXPORTER_OTLP_ENDPOINT").ok().filter(|value| !value.is_empty()),
            filter: std::env::var("RUST_LOG").unwrap_or_else(|_| "info".to_owned()),
        }
    }
}

/// Keeps telemetry running; dropping it sends the spans still waiting. Hold it in `main` until the
/// end.
#[derive(Debug)]
pub struct Guard {
    provider: Option<SdkTracerProvider>,
}

impl Drop for Guard {
    fn drop(&mut self) {
        if let Some(provider) = self.provider.take()
            && let Err(error) = provider.shutdown()
        {
            eprintln!("Telemetry did not shut down cleanly: {error}");
        }
    }
}

/// Starts logging to stderr (stdout stays free, as an MCP server over stdio needs) and, with an
/// endpoint, exports the `tracing` spans as OpenTelemetry traces. Once per process.
///
/// # Errors
///
/// When the filter does not parse, the exporter cannot be built, or logging was already started.
pub fn init(config: &Config) -> Result<Guard, Error> {
    let filter = EnvFilter::try_new(&config.filter)?;
    let logs = tracing_subscriber::fmt::layer().with_writer(std::io::stderr);
    let provider = match &config.endpoint {
        Some(endpoint) => {
            let exporter = SpanExporter::builder()
                .with_http()
                .with_endpoint(format!("{endpoint}/v1/traces"))
                .build()?;
            Some(
                SdkTracerProvider::builder()
                    .with_batch_exporter(exporter)
                    .with_resource(Resource::builder().with_service_name(config.service_name.clone()).build())
                    .build(),
            )
        }
        None => None,
    };
    let traces = provider
        .as_ref()
        .map(|provider| tracing_opentelemetry::layer().with_tracer(provider.tracer(config.service_name.clone())));
    tracing_subscriber::registry().with(filter).with(logs).with(traces).try_init()?;
    Ok(Guard { provider })
}
