import React from "react";
import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import "./auth.css";
import "./rent-theme.css";
import "./tech-overrides.css";
import "./cyber-dark.css";
import "./readability.css";
import "./telemetry-controls.css";
import { App } from "./app/App";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
