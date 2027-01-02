/** @jsxImportSource react */
// An app for colours.test.ts: a page in a chosen colour, an area, one element, and the picker.
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/sketch.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Choice,
  ColourPick,
  Design,
  Page,
  Section,
  Tint,
  type Chosen,
  type Scheme,
} from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";
import { sketch } from "@grethel-labs/design/themes/sketch";

const main = (name: string) => (
  <Button look="primary" data-testid={name}>
    {name}
  </Button>
);

function App() {
  const [colour, setColour] = useState("");
  const [music, setMusic] = useState("#6a3fc4");
  const [now, set] = useState<{ colours?: Chosen; scheme?: Scheme; theme: typeof plain }>({
    theme: plain,
    scheme: "light",
  });
  Object.assign(window, {
    setDesign: (next: object) => set((before) => ({ ...before, ...next })),
    setMusic,
  });
  return (
    <Design page theme={now.theme} scheme={now.scheme} colours={now.colours ?? colour}>
      <Page exposed name="App">
        <ColourPick id="colour" name="Colour of the app" value={colour} onChange={setColour} />
        {main("page")}
        <Design theme={sketch} scheme="dark">
          {main("inside")}
        </Design>
        <Design theme={plain} colours={null}>
          {main("own")}
        </Design>
        <Tint colour={music}>
          <Section name="Music">
            {main("element")}
            <Button disabled="It is off." data-testid="off">
              Off
            </Button>
            <Choice
              look="chips"
              name="Loud"
              options={[{ value: "yes", name: "Yes" }]}
              value="yes"
              onChange={() => undefined}
            />
          </Section>
        </Tint>
        <p>
          Text with{" "}
          <Tint colour="no colour" inline>
            {main("junk")}
          </Tint>
        </p>
      </Page>
    </Design>
  );
}

document.title = "App";
const box = document.createElement("div");
document.body.append(box);
createRoot(box).render(<App />);
