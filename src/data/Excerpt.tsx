// The few lines of a log or a file that matter, and how many are not shown. What a line means stands below
// it in plain words.
import { useState } from "react";
import { useElement } from "../elements/contract/useElement.ts";
import { announce } from "../elements/contract/words.ts";
import { Button } from "../elements/controls/Button.tsx";
import { classes, Within, type Data, type Named } from "../elements/parts/named.tsx";
import { clean, Hidden, isSecret, type Secret } from "./pieces.tsx";
import { useNumbers, useTell } from "./words.ts";

export interface ExcerptLine {
  /** Its number in the whole. */
  n?: number;
  /** In pieces where some of it is secret. */
  text: string | readonly (string | Secret)[];
  mark?: "bad" | "warn" | "info";
  /** What it means, for who does not read logs. */
  note?: string;
}

/** So many lines are left out here. */
export interface Skipped {
  skip: number;
}

export type ExcerptProps = Named &
  Data & {
    name: string;
    /** Where it is from: "wiki, today 14:06". */
    from?: string;
    lines: readonly (ExcerptLine | Skipped)[];
    /** How many lines are before and after these. */
    before?: number;
    after?: number;
    /** What stands there without lines. */
    empty?: string;
    /** The language of numbers, "de"; the browser's unless given. */
    lang?: string;
  };

const SIGNS = {
  bad: ["✕", "Error:"],
  warn: ["!", "Warning:"],
  info: ["→", "Notice:"],
} as const;

const pieces = ({ text }: ExcerptLine) => (typeof text === "string" ? [text] : text);
const isLine = (line: ExcerptLine | Skipped): line is ExcerptLine => "text" in line;

export function Excerpt(props: ExcerptProps) {
  const { id, name, from, lines, before = 0, after = 0, empty, lang, ...data } = props;
  const tell = useTell();
  const { bare } = useNumbers({ lang });
  const shown = lines.filter(isLine);
  const plain = (line: ExcerptLine) =>
    pieces(line)
      .map((piece) => (isSecret(piece) ? `[${tell("hidden")}]` : clean(piece)))
      .join("");
  const marked = shown.filter(({ mark }) => mark);
  const value = (marked.length ? marked : shown)
    .map((line) => [plain(line), line.note].filter(Boolean).join(" – "))
    .join("\n");
  const state = marked.some(({ mark }) => mark === "bad") ? "problem" : undefined;
  const el = useElement(
    id ? { id, kind: "text", name, value, state: shown.length ? state : "empty" } : null,
  );
  const skipped = (count: number, where: string) =>
    tell(count === 1 ? `1 line ${where}` : `{count} lines ${where}`, { count: bare(count) });
  return (
    <figure {...data} {...el} className="gl-excerpt">
      <figcaption className="gl-data-head">
        <span>
          <b>{name}</b>
          {from && <span className="gl-data-quiet gl-excerpt-origin">{from}</span>}
        </span>
        {shown.length > 0 && (
          <Within of={id}>
            <CopyLines text={shown.map(plain).join("\n")} />
          </Within>
        )}
      </figcaption>
      {shown.length === 0 ? (
        <p className="gl-data-none">{empty ?? tell("Nothing stands here.")}</p>
      ) : (
        <ol>
          {before > 0 && <li className="gl-excerpt-skip">{skipped(before, "before")}</li>}
          {lines.map((line, i) =>
            isLine(line) ? (
              <Line key={i} line={line} />
            ) : (
              <li key={i} className="gl-excerpt-skip">
                {skipped(line.skip, "left out")}
              </li>
            ),
          )}
          {after > 0 && <li className="gl-excerpt-skip">{skipped(after, "after")}</li>}
        </ol>
      )}
    </figure>
  );
}

function Line({ line }: { line: ExcerptLine }) {
  const tell = useTell();
  const { n, mark, note } = line;
  return (
    <li className={classes("gl-excerpt-line", mark && `gl-excerpt-${mark}`)}>
      <span className="gl-excerpt-n">{n}</span>
      <span className="gl-excerpt-sign">
        {mark && (
          <>
            <span aria-hidden="true">{SIGNS[mark][0]}</span>
            <span className="gl-unseen">{tell(SIGNS[mark][1])} </span>
          </>
        )}
      </span>
      <span>
        {/* A log is written from left to right, on any page. */}
        <code dir="ltr">
          {pieces(line).map((piece, i) => (isSecret(piece) ? <Hidden key={i} /> : clean(piece)))}
        </code>
        {note && <span className="gl-excerpt-note">{note}</span>}
      </span>
    </li>
  );
}

function CopyLines({ text }: { text: string }) {
  const tell = useTell();
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      announce(tell("Copied"));
    } catch {
      // Not over plain http, or not allowed.
      announce(tell("It cannot be copied here. Select the lines yourself."));
    }
  };
  const done = copied === text;
  return (
    <Button small look="quiet" icon={done ? "check" : "copy"} onPress={copy}>
      {tell(done ? "Copied" : "Copy")}
    </Button>
  );
}
