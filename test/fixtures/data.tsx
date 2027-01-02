/** @jsxImportSource react */
// An app for data.test.ts: the forms for data in the index of a page, in the language of the app.
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/sketch.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Change, Effects, Excerpt, Measure, Trend } from "@grethel-labs/design/data";
import { Design, Page } from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";
import { sketch } from "@grethel-labs/design/themes/sketch";

const THEMES = { plain, sketch };
const GERMAN: Record<string, string> = {
  "nearly at the limit": "wird knapp",
  "Show {count} more": "{count} weitere zeigen",
  "no data": "keine Daten",
};
const texts = { say: (text: string) => GERMAN[text] ?? text };
const hours = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    at: `today, ${i}:00`,
    short: `${i}:00`,
    value: i === 5 || i === 6 ? null : i * 10,
  }));
const LONG = "averylongwordwithoutaspace".repeat(8);

function App() {
  const [theme, setTheme] = useState<keyof typeof THEMES>("plain");
  const [count, setCount] = useState(13);
  const [value, setValue] = useState<number | null>(27);
  Object.assign(window, { setTheme, setCount, setValue });
  return (
    <Design page theme={THEMES[theme]} scheme="light">
      <Page exposed name="App" texts={texts}>
        <div id="room">
          <Measure
            id="memory"
            name="Memory"
            value={value}
            max={32}
            unit="GB"
            bad="high"
            lang="de"
          />
          <Trend id="load" name="Load" unit="%" points={hours(count)} lang="en" />
          <Excerpt
            id="log"
            name="Log"
            lines={[
              { n: 1, text: `first ${LONG}` },
              { n: 2, mark: "bad", text: ["password ", { secret: true }], note: "It failed." },
            ]}
            after={1}
            lang="en"
          />
          <Change
            id="settings"
            name="Settings"
            rows={[
              { name: "Memory", from: "4 GB", to: "8 GB" },
              { name: "Password", from: { secret: true }, to: { secret: true } },
              { name: LONG, from: LONG, to: `${LONG}2` },
            ]}
            lang="en"
          />
          <Effects
            id="effects"
            name="Effects"
            items={[
              ...Array.from({ length: 9 }, (_, i) => ({
                kind: "gone" as const,
                name: `Draft ${i + 1}`,
              })),
              ...Array.from({ length: 9 }, (_, i) => ({
                kind: "stops" as const,
                name: `App ${i + 1}`,
                time: "2 min",
              })),
            ]}
            back={false}
            lang="en"
          />
          <Effects id="untouched" name="Untouched" items={[]} lang="en" />
        </div>
        <div dir="rtl">
          <Measure name="Right to left" value={10} max={100} bad="high" />
        </div>
      </Page>
    </Design>
  );
}

const box = document.createElement("div");
document.title = "App";
document.body.append(box);
createRoot(box).render(<App />);
