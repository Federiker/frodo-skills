import { greeting } from "%%scope%%/core";
import { useId, useState } from "react";

/** Greets the name typed: the scaffold's sample island, to be replaced by the site's own. */
export function Greeter() {
  const nameId = useId();
  const [name, setName] = useState("");
  const message = name.trim() === "" ? "" : greeting(name);

  return (
    <section>
      <label htmlFor={nameId}>Name</label>
      <input id={nameId} value={name} onChange={(event) => setName(event.target.value)} />
      <p role="status">{message}</p>
    </section>
  );
}
