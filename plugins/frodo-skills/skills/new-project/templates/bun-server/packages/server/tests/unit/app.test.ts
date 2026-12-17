import { describe, expect, it } from "vitest";

import { handle } from "../../src/app";

const get = (path: string) => handle(new Request(`http://localhost${path}`));

describe("handle", () => {
  it("answers the health check", async () => {
    const response = await get("/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("greets the name in the query", async () => {
    expect(await (await get("/greeting?name=Ada")).json()).toEqual({ greeting: "Hello, Ada!" });
  });

  it("reports a missing name as a bad request", async () => {
    const response = await get("/greeting");
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "A name is needed." });
  });

  it("answers anything else with 404", async () => {
    expect((await get("/elsewhere")).status).toBe(404);
  });
});
