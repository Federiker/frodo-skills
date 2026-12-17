import { describe, expect, it } from "vitest";

import { isBrowserKey, isTextField, keepBrowserOut } from "../../src/frame/browserKeys";

const keys = { key: "x", ctrlKey: false, metaKey: false, altKey: false };

describe("the browser's keys", () => {
  it("are the reload, find, print and save keys, and F3, F5 and F7", () => {
    expect(isBrowserKey({ ...keys, key: "p", ctrlKey: true })).toBe(true);
    expect(isBrowserKey({ ...keys, key: "R", metaKey: true })).toBe(true);
    expect(isBrowserKey({ ...keys, key: "F5" })).toBe(true);
    expect(isBrowserKey({ ...keys, key: "p", ctrlKey: true, altKey: true })).toBe(false);
    expect(isBrowserKey({ ...keys, key: "c", ctrlKey: true })).toBe(false);
    expect(isBrowserKey({ ...keys, key: "p" })).toBe(false);
  });

  it("tell a text field from other controls", () => {
    expect(isTextField(document.createElement("textarea"))).toBe(true);
    expect(isTextField(document.createElement("input"))).toBe(true);
    const box = document.createElement("input");
    box.type = "checkbox";
    expect(isTextField(box)).toBe(false);
    expect(isTextField(document.createElement("div"))).toBe(false);
    expect(isTextField(null)).toBe(false);
    // A field in the saved page's frame, whose elements are of another window's classes.
    expect(isTextField({ localName: "input", type: "search" } as unknown as EventTarget)).toBe(true);
    expect(isTextField({ localName: "input", type: "submit" } as unknown as EventTarget)).toBe(false);
  });

  it("are kept from the browser, and its menu everywhere but the text fields", () => {
    const stop = keepBrowserOut();
    const print = new KeyboardEvent("keydown", { key: "p", ctrlKey: true, cancelable: true });
    window.dispatchEvent(print);
    expect(print.defaultPrevented).toBe(true);
    const field = document.body.appendChild(document.createElement("input"));
    const inField = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    field.dispatchEvent(inField);
    expect(inField.defaultPrevented).toBe(false);
    const elsewhere = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    document.body.dispatchEvent(elsewhere);
    expect(elsewhere.defaultPrevented).toBe(true);
    field.remove();
    stop();
  });

  it("are kept out of a page in a frame too, until it is let go", () => {
    const page = document.implementation.createHTMLDocument("Saved");
    page.body.innerHTML = "<p>Words</p><textarea></textarea>";
    const stop = keepBrowserOut(page);
    const press = (target: EventTarget, event: Event) => {
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const menu = () => new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    const find = () => new KeyboardEvent("keydown", { key: "f", ctrlKey: true, bubbles: true, cancelable: true });
    const words = page.querySelector("p") as Element;
    expect(press(words, menu())).toBe(true);
    expect(press(page.querySelector("textarea") as Element, menu())).toBe(false);
    expect(press(words, find())).toBe(true);
    stop();
    expect(press(words, menu())).toBe(false);
    expect(press(words, find())).toBe(false);
  });
});
