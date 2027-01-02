/** @jsxImportSource react */
// An app for ground.test.ts: a page with a pattern, a part with another one, and what chooses them.
import "@grethel-labs/design/elements.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Design,
  Ground,
  Link,
  Page,
  PatternPick,
  Text,
  type PatternValue,
} from "@grethel-labs/design/elements";
import { labyrinth, mandala, plait, type Pattern } from "@grethel-labs/design/patterns";
import { plain } from "@grethel-labs/design/themes/plain";

const broken: Pattern = {
  name: "broken",
  title: "Broken",
  draw: () => [{ part: "line", width: 2, d: 'M0 0"/><script>' }],
};
const PATTERNS = [mandala, labyrinth, plait, broken];

function App() {
  const [value, set] = useState<PatternValue>({
    pattern: "labyrinth",
    seed: 7,
    density: 3,
    strength: 100,
  });
  const [scheme, setScheme] = useState<"light" | "dark">("light");
  Object.assign(window, { setScheme, setPattern: set });
  return (
    <Design page theme={plain} scheme={scheme}>
      <Page exposed name="App">
        <Ground page {...value} pattern={PATTERNS.find(({ name }) => name === value.pattern)}>
          <PatternPick
            id="ground"
            name="Pattern of the app"
            patterns={PATTERNS}
            value={value}
            onChange={set}
          />
          <Text>
            Text with <Link to="/somewhere">a link</Link> on the pattern.
          </Text>
          <div style={{ height: 1500 }} />
          <div data-testid="part">
            <Ground pattern={mandala} seed="garden" density={Number.NaN} strength={900}>
              <Text>A part.</Text>
            </Ground>
          </div>
        </Ground>
      </Page>
    </Design>
  );
}

const box = document.createElement("div");
document.title = "App";
document.body.append(box);
createRoot(box).render(<App />);
