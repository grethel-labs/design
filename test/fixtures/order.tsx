/** @jsxImportSource react */
// An app for order.test.ts: parts that wait for their data, and words that are typed.
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/sketch.css";
import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  Button,
  Page,
  Section,
  Text,
  Typed,
  typeOut,
  useTurns,
  Waits,
} from "@grethel-labs/design/elements";
import { paint } from "@grethel-labs/design/paint";
import { sketch } from "@grethel-labs/design/themes/sketch";

const nothing = () => undefined;
const One = ({ id, waits, children }: { id: string; waits: boolean; children?: ReactNode }) => (
  <>
    <Waits on={waits} />
    {!waits && (
      <Section id={id} name={id}>
        {children}
        <Button id={`${id}/go`} name={`Go ${id}`} effect="look" onPress={nothing} />
      </Section>
    )}
  </>
);

function App() {
  const box = useRef<HTMLElement>(null);
  const [waiting, wait] = useState<Record<string, boolean>>({ second: true });
  const [words, say] = useState("");
  Object.assign(window, {
    wait: (now: Record<string, boolean>) => flushSync(() => wait(now)),
    say: (now: string) => flushSync(() => say(now)),
    typeOut: () => typeOut(document.querySelector("#rich")!),
  });
  useTurns(box);
  return (
    <main ref={box}>
      <details>
        <summary>Closed</summary>
        <Waits on />
      </details>
      <One id="first" waits={!!waiting.first} />
      <One id="second" waits={!!waiting.second} />
      <div>
        <One id="third" waits={!!waiting.third} />
        <p role="status" data-announces="" />
      </div>
      <Text id="words" name="Words">
        <Typed text={words} />
      </Text>
      <div id="rich">
        Bold <b>words</b>, a <a href="#x">link</a>
        <ul>
          <li>and a list</li>
        </ul>
      </div>
    </main>
  );
}

paint(sketch);
const box = document.createElement("div");
box.dataset.glTheme = "sketch";
document.body.append(box);
createRoot(box).render(
  <Page exposed name="App">
    <App />
  </Page>,
);
