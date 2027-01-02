/** @jsxImportSource react */
// An app for drawings.test.ts: drawings in the index of a page, in a room that can be made narrow.
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/sketch.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Beat, Flow, HostBox, Stations, Timeline } from "@grethel-labs/design/drawings";
import { Design, Page } from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";
import { sketch } from "@grethel-labs/design/themes/sketch";

const THEMES = { plain, sketch };
const GERMAN: Record<string, string> = {
  "{label}: {done} of {total}": "{label}: {done} von {total}",
  "By itself:": "Von selbst:",
};
const texts = { say: (text: string) => GERMAN[text] ?? text };

function App() {
  const [theme, setTheme] = useState<keyof typeof THEMES>("plain");
  const [step, setStep] = useState(1);
  Object.assign(window, { setTheme, setStep });
  return (
    <Design page theme={THEMES[theme]} scheme="light">
      <Page exposed name="App" texts={texts}>
        <div id="room">
          <Flow
            label="The sensor sends to the broker"
            stages={[
              { things: [{ key: "sensor", name: "Sensor" }] },
              {
                by: "sends",
                things: [
                  {
                    key: "broker",
                    name: "Broker",
                    note: "on the small server",
                    to: { id: "flow/broker", path: "/broker" },
                  },
                ],
              },
            ]}
          />
        </div>
        <div dir="rtl">
          <Flow
            label="From right to left"
            stages={[{ things: [{ key: "a", name: "A" }] }, { things: [{ key: "b", name: "B" }] }]}
          />
          <div dir="ltr">
            <Flow
              label="From left to right inside"
              stages={[
                { things: [{ key: "a", name: "A" }] },
                { things: [{ key: "b", name: "B" }] },
              ]}
            />
          </div>
        </div>
        <HostBox
          label="The server runs Wiki"
          host={{ key: "server", name: "Server" }}
          inside={[{ key: "wiki", name: "Wiki" }]}
        />
        <Timeline
          label="Installed on Monday"
          events={[
            { key: "2", when: "Tuesday", by: "system", name: "Restarted" },
            { key: "1", when: "Monday", by: "person", name: "Installed" },
          ]}
        />
        <Timeline
          label="Who did it"
          events={[
            { key: "2", when: "Tuesday", by: "system", name: "Restarted", to: { path: "/log" } },
            { key: "1", when: "Monday", by: "person", name: "Installed" },
          ]}
        />
        <Stations done={step} total={4} label="Steps" />
        <Stations done={3} total={9} label="Many" />
        <Beat done={999} total={1000} label="$& Rows" />
        <Beat done={9} total={5} label="Too far" />
        <Beat done={Number.NaN} total={-3} label="Odd" />
        <Beat done={Number.POSITIVE_INFINITY} total={2.9} label="Endless" />
      </Page>
    </Design>
  );
}

const box = document.createElement("div");
document.title = "App";
document.body.append(box);
createRoot(box).render(<App />);
