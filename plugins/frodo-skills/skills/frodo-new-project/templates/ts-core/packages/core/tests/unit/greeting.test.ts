import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { greeting } from "../../src/greeting";

describe("greeting", () => {
  it("greets a name, trimmed", () => {
    expect(greeting("  Ada ")).toBe("Hello, Ada!");
  });

  it("refuses an empty name", () => {
    expect(() => greeting("   ")).toThrow("A name is needed.");
  });

  // Properties hold for every input fast-check generates, not only the examples above.
  it("greets every name that has a visible character, without its surrounding spaces", () => {
    const name = fc.tuple(fc.stringMatching(/^\s*$/), fc.stringMatching(/^\S(.*\S)?$/), fc.stringMatching(/^\s*$/));
    fc.assert(
      fc.property(name, ([before, core, after]) => {
        expect(greeting(`${before}${core}${after}`)).toBe(`Hello, ${core}!`);
      }),
    );
  });

  it("refuses every name made only of whitespace", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^\s*$/), (blank) => {
        expect(() => greeting(blank)).toThrow("A name is needed.");
      }),
    );
  });
});
