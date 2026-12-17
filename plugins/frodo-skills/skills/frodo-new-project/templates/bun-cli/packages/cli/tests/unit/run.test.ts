import { describe, expect, it } from "vitest";

import { run } from "../../src/run";

describe("run", () => {
  it("prints the usage for --help", () => {
    expect(run(["--help"])).toEqual({ code: 0, output: "Usage: %%name%% <name>" });
  });

  it("greets the name it is given", () => {
    expect(run(["Ada"])).toEqual({ code: 0, output: "Hello, Ada!" });
  });

  it("fails with the usage without exactly one name", () => {
    expect(run([]).code).toBe(2);
    expect(run(["Ada", "Grace"]).code).toBe(2);
  });

  it("reports the core's errors", () => {
    expect(run([" "])).toEqual({ code: 1, error: "A name is needed." });
  });
});
