import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Greeter } from "../../src/components/Greeter";

describe("Greeter", () => {
  it("greets the name typed", async () => {
    render(<Greeter />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    expect(screen.getByRole("status")).toHaveTextContent("Hello, Ada!");
  });

  it("shows nothing for a blank name", async () => {
    render(<Greeter />);
    await userEvent.type(screen.getByLabelText("Name"), "   ");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
