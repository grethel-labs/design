// A sentence that is typed very fast. All of it is there from the first frame: a screen reader gets it at
// once, and what is not typed yet only cannot be seen, so nothing moves.
import { useLayoutEffect, useRef } from "react";
import { count } from "../typing.ts";

/** When `text` only grows (an answer that is streamed) the typing goes on where it was. */
export function Typed({ text }: { text: string }) {
  const on = useRef<HTMLSpanElement>(null);
  const off = useRef<HTMLSpanElement>(null);
  const last = useRef({ text: "", shown: 0 });
  useLayoutEffect(() => {
    const letters = Array.from(text);
    const more = last.current.text !== "" && text.startsWith(last.current.text);
    const show = (shown: number) => {
      last.current = { text, shown };
      on.current!.textContent = letters.slice(0, shown).join("");
      off.current!.textContent = letters.slice(shown).join("");
    };
    const from = more ? last.current.shown : 0;
    return count(on.current!, letters.length, show, { from, more });
  }, [text]);
  return (
    <span className="gl-typed">
      <span className="gl-unseen" aria-live="polite">
        {text}
      </span>
      <span aria-hidden="true">
        <span ref={on} />
        <span ref={off} className="gl-typed-later" />
      </span>
    </span>
  );
}
