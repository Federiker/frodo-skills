import type { WindowCalls } from "%%scope%%/client";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { App } from "../../src/App";

// The interface talks to the native side only through the client, so its tests mock the client.
const { greet } = vi.hoisted(() => ({ greet: vi.fn<(name: string) => Promise<string>>() }));
vi.mock("%%scope%%/client", () => ({ greet }));

function windowCalls(frame: WindowCalls["frame"] = "custom"): WindowCalls & { resized: () => void } {
  let onResize = () => {};
  return {
    frame,
    minimize: vi.fn(async () => {}),
    toggleMaximize: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    isMaximized: vi.fn(async () => false),
    onResized: vi.fn(async (handler: () => void) => {
      onResize = handler;
      return () => {};
    }),
    paint: vi.fn(async () => {}),
    resized: () => onResize(),
  };
}

describe("the title bar", () => {
  it("says it is the preview in a browser", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "%%title%%" })).toBeInTheDocument();
    expect(screen.getByText("Preview")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("has the window's own buttons in the app, and paints the window behind the page", async () => {
    document.documentElement.style.setProperty("--background", "#f6f5f1");
    const calls = windowCalls();
    render(<App window={calls} />);
    expect(screen.queryByText("Preview")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "%%minimizeWord%%" }));
    await userEvent.click(screen.getByRole("button", { name: "%%maximizeWord%%" }));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(calls.minimize).toHaveBeenCalled();
    expect(calls.toggleMaximize).toHaveBeenCalled();
    expect(calls.close).toHaveBeenCalled();
    expect(calls.paint).toHaveBeenCalledWith("#f6f5f1");
    document.documentElement.style.removeProperty("--background");
  });

  it("offers Restore once the window fills the screen", async () => {
    let maximized = false;
    const calls = windowCalls();
    calls.isMaximized = vi.fn(async () => maximized);
    render(<App window={calls} />);
    expect(await screen.findByRole("button", { name: "%%maximizeWord%%" })).toBeInTheDocument();
    maximized = true;
    await act(async () => calls.resized());
    expect(await screen.findByRole("button", { name: "Restore" })).toBeInTheDocument();
  });

  it("logs a window call the system declines", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const calls = windowCalls();
    calls.minimize = vi.fn(async () => {
      throw new Error("declined");
    });
    render(<App window={calls} />);
    await userEvent.click(screen.getByRole("button", { name: "%%minimizeWord%%" }));
    expect(logged).toHaveBeenCalled();
  });

  it("leaves the buttons to macOS, which draws its own", () => {
    render(<App window={windowCalls("macOverlay")} />);
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(screen.queryByText("Preview")).not.toBeInTheDocument();
  });
});

describe("the sample screen", () => {
  it("shows the native greeting for the name typed", async () => {
    greet.mockResolvedValue("Hello, Ada!");
    render(<App />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await userEvent.click(screen.getByRole("button", { name: "Greet" }));
    expect(greet).toHaveBeenCalledWith("Ada");
    expect(await screen.findByText("Hello, Ada!")).toBeInTheDocument();
  });

  it("shows the native side's error", async () => {
    greet.mockRejectedValue("a name is needed");
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Greet" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("a name is needed");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
