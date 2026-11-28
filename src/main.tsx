import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/outfit";
import "@app/styles/index.css";

import { Bootstrap } from "@app/bootstrap";

const root = document.getElementById("root");
if (!root) throw new Error("root element is missing");

createRoot(root).render(
  <StrictMode>
    <Bootstrap />
  </StrictMode>,
);
