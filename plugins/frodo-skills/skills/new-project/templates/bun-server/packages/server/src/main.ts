// The server's entry point: only wiring, so the behaviour lives (and is tested) in app.ts.
@@if otel
import { startTelemetry } from "%%scope%%/telemetry";

@@end
import { handle } from "./app";

@@if otel
startTelemetry("%%name%%-server");
@@end

const port = Number(process.env.PORT) || 3000;
const server = Bun.serve({ port, hostname: "127.0.0.1", fetch: handle });
console.log(`Listening on ${server.url}`);
