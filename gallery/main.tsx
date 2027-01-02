import "./gallery.css";
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/drawings/diagram.css";
import "@grethel-labs/design/themes/knot.css";
import "@grethel-labs/design/themes/sketch.css";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  ColourPick,
  Design,
  Ground,
  Page,
  PatternPick,
  type Scheme,
} from "@grethel-labs/design/elements";
import { knot } from "@grethel-labs/design/themes/knot";
import { paint } from "@grethel-labs/design/paint";
import { plain } from "@grethel-labs/design/themes/plain";
import { sketch } from "@grethel-labs/design/themes/sketch";
import { groups, PATTERNS } from "./examples.tsx";
import { Marks } from "./Marks.tsx";

const THEMES = [plain, sketch, knot];
const SCHEMES: readonly Scheme[] = ["auto", "light", "dark"];

function All({ place }: { place: string }) {
  const id = (name: string) => `${place}-${name}`;
  const open = () => (document.getElementById(id("sure")) as HTMLDialogElement).showModal();
  const examples = Object.entries(groups(id)).map(([title, examples]) => (
    <section key={title} className={title === "Button" || title === "State" ? "row" : "stack"}>
      <h2>{title}</h2>
      {title === "Dialog" && <Button onPress={open}>Open the dialog</Button>}
      {Object.entries(examples).map(([name, element]) => (
        <div key={name} data-example={name}>
          {element}
        </div>
      ))}
    </section>
  ));
  return [...examples, <Marks key="marks" place={place} />];
}

function Choice<T extends string>(props: {
  title: string;
  options: readonly T[];
  value: T;
  onChoose: (value: T) => void;
}) {
  return (
    <fieldset className="row">
      <legend>{props.title}</legend>
      {props.options.map((name) => (
        <Button key={name} pressed={props.value === name} onPress={() => props.onChoose(name)}>
          {name}
        </Button>
      ))}
    </fieldset>
  );
}

function Gallery() {
  const [theme, setTheme] = useState("plain");
  const [scheme, setScheme] = useState<Scheme>("auto");
  const [colour, setColour] = useState("");
  const [ground, setGround] = useState({ pattern: "", seed: 29920, density: 3, strength: 60 });
  // The area without a <Design> of its own, and themes inside others.
  useEffect(() => paint(THEMES), []);
  const now = THEMES.find(({ name }) => name === theme)!;
  return (
    <Design page theme={now} scheme={scheme} colours={colour}>
      <Ground page {...ground} pattern={PATTERNS.find((one) => one.name === ground.pattern)}>
        <main>
          <h1 className="gl-title">Gallery</h1>
          <Choice
            title="Theme"
            options={THEMES.map(({ name }) => name)}
            value={theme}
            onChoose={setTheme}
          />
          <Choice title="Light or dark" options={SCHEMES} value={scheme} onChoose={setScheme} />
          <ColourPick name="Colour" value={colour} onChange={setColour} />
          <PatternPick name="Pattern" patterns={PATTERNS} value={ground} onChange={setGround} />
          <All place="page" />
          {THEMES.map((inner) => (
            <Design key={inner.name} theme={inner} scheme="dark" colours={null}>
              <section className="area" data-area={inner.name}>
                <h2>An area of its own: {inner.name}, dark</h2>
                <All place={inner.name} />
              </section>
            </Design>
          ))}
          <section className="area" data-area="scheme-only" data-gl-scheme="light">
            <h2>An area that is always light</h2>
            <All place="light" />
          </section>
        </main>
      </Ground>
    </Design>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page name="Gallery">
      <Gallery />
    </Page>
  </StrictMode>,
);
