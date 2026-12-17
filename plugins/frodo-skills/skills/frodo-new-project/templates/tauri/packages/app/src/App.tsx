import { greet, type WindowCalls } from "%%scope%%/client";
import { type FormEvent, useId, useState } from "react";

import { Header } from "./frame/Header";
import { usePaintedWindow } from "./frame/usePaintedWindow";
import { WindowProvider } from "./frame/WindowContext";

/** The app; `window` is the Tauri window's calls, or undefined in the browser's preview. */
export function App({ window }: { window?: WindowCalls | undefined }) {
  return (
    <WindowProvider value={window}>
      <Frame />
    </WindowProvider>
  );
}

/** The title bar and the screen under it; only the screen scrolls, the frame never does. */
function Frame() {
  usePaintedWindow();
  return (
    <div className="app">
      <Header />
      <main className="main">
        <Greeter />
      </main>
    </div>
  );
}

/** The scaffold's sample screen, to be replaced by the project's first real one. */
function Greeter() {
  const nameId = useId();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      setMessage(await greet(name));
    } catch (failure) {
      setMessage("");
      setError(String(failure));
    }
  }

  return (
    <div className="screen">
      <form className="greeter" onSubmit={submit}>
        <label htmlFor={nameId}>Name</label>
        <input id={nameId} className="field" value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit" className="button">
          Greet
        </button>
      </form>
      <p role="status">{message}</p>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
