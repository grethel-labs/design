/** @jsxImportSource react */
// An app for diagram.test.ts: a diagram whose source, colours and theme change.
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/sketch.css";
import "@grethel-labs/design/drawings/diagram.css";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { Diagram } from "@grethel-labs/design/drawings/diagram";
import { Design, type Scheme } from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";
import { sketch } from "@grethel-labs/design/themes/sketch";

const THEMES = { plain, sketch };

function App() {
  const [theme, setTheme] = useState<keyof typeof THEMES>("plain");
  const [scheme, setScheme] = useState<Scheme>("light");
  const [colours, setColours] = useState("");
  const [there, setThere] = useState(true);
  const [source, setSource] = useState("@startuml\n[Sensor] --> [Broker] : sends\n@enduml");
  Object.assign(window, { setTheme, setScheme, setColours, setSource, setThere });
  return (
    <Design page theme={THEMES[theme]} scheme={scheme} colours={colours}>
      {there && <Diagram source={source} label="The sensor sends to the broker" ratio={2} />}
    </Design>
  );
}

const box = document.createElement("div");
document.title = "App";
document.body.append(box);
createRoot(box).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
