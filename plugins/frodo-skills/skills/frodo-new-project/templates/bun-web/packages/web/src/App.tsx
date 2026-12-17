import { greeting } from "%%scope%%/core";
import { useId, useState } from "react";

export function App() {
  const nameId = useId();
  const [name, setName] = useState("");
  const message = name.trim() === "" ? "" : greeting(name);

  return (
    <main>
      <h1>%%title%%</h1>
      <label htmlFor={nameId}>Name</label>
      <input id={nameId} value={name} onChange={(event) => setName(event.target.value)} />
      <p role="status">{message}</p>
    </main>
  );
}
