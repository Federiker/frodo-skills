import { describe, expect, it } from "vitest";

import { scrollable } from "../../src/lib/prose";

describe("what may be wider than a phone", () => {
  it("is a table in a box the keyboard reaches", () => {
    expect(scrollable("<p>a</p><table><tr><td>b</td></tr></table>")).toBe(
      '<p>a</p><div class="scroll" tabindex="0"><table><tr><td>b</td></tr></table></div>',
    );
  });

  it("is a block of code the keyboard reaches, once", () => {
    expect(scrollable("<pre><code>a</code></pre>")).toBe('<pre tabindex="0"><code>a</code></pre>');
    expect(scrollable('<pre class="x" tabindex="0">a</pre>')).toBe('<pre class="x" tabindex="0">a</pre>');
  });

  it("is nothing else", () => {
    expect(scrollable("<p>&lt;table&gt;</p>")).toBe("<p>&lt;table&gt;</p>");
  });
});
