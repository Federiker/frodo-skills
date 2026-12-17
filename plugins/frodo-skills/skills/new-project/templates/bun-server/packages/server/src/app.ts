import { greeting } from "%%scope%%/core";
@@if otel
import { withSpan } from "%%scope%%/telemetry";
@@end

@@if otel
/** Answers one request, traced; standard Request and Response only, so tests need no running server. */
export async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  return withSpan(`${request.method} ${pathname}`, () => route(request), {
    "http.request.method": request.method,
    "url.path": pathname,
  });
}

async function route(request: Request): Promise<Response> {
  const url = new URL(request.url);
@@else
/** Answers one request; standard Request and Response only, so tests need no running server. */
export async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
@@end
  if (request.method === "GET" && url.pathname === "/health") return Response.json({ ok: true });
  if (request.method === "GET" && url.pathname === "/greeting") {
    try {
      return Response.json({ greeting: greeting(url.searchParams.get("name") ?? "") });
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : String(error) }, { status: 400 });
    }
  }
  return Response.json({ error: "Not found." }, { status: 404 });
}
