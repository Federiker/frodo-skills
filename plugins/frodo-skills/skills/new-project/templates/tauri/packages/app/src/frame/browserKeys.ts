/** The keys WebView2 takes as a browser's: reload, find, print, downloads, source, save the page, caret browsing. */
const CONTROL_KEYS = new Set(["f", "g", "j", "p", "r", "s", "u"]);
const FUNCTION_KEYS = new Set(["F3", "F5", "F7"]);
/** The inputs that take no typing: their menu is the app's. */
const NOT_TEXT = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

type Keys = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">;

/** Whether a key is one of the browser's own, which an app must not answer to. */
export function isBrowserKey({ key, ctrlKey, metaKey, altKey }: Keys): boolean {
  if (FUNCTION_KEYS.has(key)) return true;
  return (ctrlKey || metaKey) && !altKey && CONTROL_KEYS.has(key.toLowerCase());
}

/**
 * Whether a press is in a field whose menu cuts, copies and pastes: told by its tag, so a field in the saved page's
 * frame (another window, with its own element classes) is one too.
 */
export function isTextField(target: EventTarget | null): boolean {
  const element = target as Partial<HTMLInputElement> | null;
  if (element?.localName === "textarea") return true;
  return element?.localName === "input" && !NOT_TEXT.has(element.type ?? "");
}

/**
 * Keeps the browser's keys and its menu out of the app, or out of a page in a frame (`target`), whose keys and right
 * clicks do not reach the window: the menu stays in the text fields, where it cuts and pastes. Returns what stops it.
 */
export function keepBrowserOut(target: Window | Document = window): () => void {
  const keys = (event: Event) => {
    if (isBrowserKey(event as KeyboardEvent)) event.preventDefault();
  };
  const menu = (event: Event) => {
    if (!isTextField(event.target)) event.preventDefault();
  };
  target.addEventListener("keydown", keys, { capture: true });
  target.addEventListener("contextmenu", menu);
  return () => {
    target.removeEventListener("keydown", keys, { capture: true });
    target.removeEventListener("contextmenu", menu);
  };
}
