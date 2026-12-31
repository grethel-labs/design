// A value to copy, such as a code or a command.
import { useRef, useState } from "react";
import { announce } from "../contract/words.ts";
import { classes, useSay, type Data } from "../parts/named.tsx";
import { Button } from "./Button.tsx";

export type CopyProps = Data & {
  value: string;
  /** What it is; read out. */
  name: string;
  /** It keeps its lines: the content of a file. */
  block?: boolean;
};

export function Copy({ value, name, block = false, ...data }: CopyProps) {
  const say = useSay();
  const words = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const done = copied === value;
  const Words = block ? "pre" : "code";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      announce(say("Copied"));
    } catch {
      // Not over plain http, or not allowed: then it is selected, for the person's own keys.
      getSelection()?.selectAllChildren(words.current!);
      announce(say("It is selected. Copy it with your keyboard."));
    }
  };
  return (
    <div {...data} className="gl-copy" role="group" aria-label={name}>
      {/* It scrolls when it is long, and the keyboard has to reach it for that. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <Words ref={words} className={classes("gl-code", block && "gl-code-block")} tabIndex={0}>
        {value}
      </Words>
      <Button small icon={done ? "check" : "copy"} effect="look" onPress={copy}>
        {say(done ? "Copied" : "Copy")}
      </Button>
    </div>
  );
}
