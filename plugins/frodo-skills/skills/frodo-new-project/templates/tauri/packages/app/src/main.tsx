import "./styles/index.css";

import { appWindow } from "%%scope%%/client";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { keepBrowserOut } from "./frame/browserKeys";

// The installed app answers none of the browser's own keys; while developing they stay (reload, devtools).
if (!import.meta.env.DEV) keepBrowserOut();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App window={appWindow()} />
  </StrictMode>,
);
