import React from "react";
import ReactDOM from "react-dom/client";
import { setGlassTempo } from "@/components/liquid-glass/engine";
import App from "./App";
import "./styles/ios-tokens.css";

setGlassTempo("quick");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
