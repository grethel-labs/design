import "./gallery.css";
import "@grethel-labs/design/elements.css";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Design, type Scheme } from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";
import { EXAMPLES } from "./examples.tsx";

const SCHEMES: readonly Scheme[] = ["auto", "light", "dark"];

function All() {
  return (
    <div className="row">
      {Object.entries(EXAMPLES).map(([name, element]) => (
        <span key={name} data-example={name}>
          {element}
        </span>
      ))}
    </div>
  );
}

function Gallery() {
  const [scheme, setScheme] = useState<Scheme>("auto");
  const choose = (next: Scheme) => {
    document.documentElement.dataset.glScheme = next;
    setScheme(next);
  };
  return (
    <main>
      <h1>Gallery</h1>
      <fieldset className="row">
        <legend>Light or dark</legend>
        {SCHEMES.map((name) => (
          <Button key={name} pressed={scheme === name} onPress={() => choose(name)}>
            {name}
          </Button>
        ))}
      </fieldset>
      <h2>Button</h2>
      <All />
      {(["light", "dark"] as const).map((name) => (
        <Design key={name} theme={plain} scheme={name}>
          <section className="area" data-area={name}>
            <h2>Area, always {name}</h2>
            <All />
          </section>
        </Design>
      ))}
      <section className="area" data-area="scheme-only" data-gl-scheme="dark">
        <h2>Inner area with a scheme of its own</h2>
        <All />
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
);
