import { join, normalize } from "node:path";

/** Serves a folder of plain files on this computer only, as a static host would: folders' index.html, 404.html. */
export function serveFolder(folder: string, port: number) {
  return Bun.serve({
    port,
    hostname: "127.0.0.1",
    async fetch(request) {
      const path = decodeURIComponent(new URL(request.url).pathname);
      const inside = normalize(path.endsWith("/") ? `${path}index.html` : path);
      const file = Bun.file(join(folder, inside));
      if (await file.exists()) return new Response(file);
      const missing = Bun.file(join(folder, "404.html"));
      return (await missing.exists()) ? new Response(missing, { status: 404 }) : new Response("Not found", { status: 404 });
    },
  });
}
