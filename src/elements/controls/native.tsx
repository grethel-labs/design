// The browser's own controls inside an outline. Field, Choice, Switch and Setting are built from them.
import type { ComponentProps, ReactNode } from "react";
import type { ElementProps } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { classes, type Data } from "../parts/named.tsx";
import { offBecause } from "./why.ts";

/** What makes a node an element of the page. */
type El = { el?: Partial<ElementProps> };

type TextBoxProps = Omit<ComponentProps<"input">, "onChange" | "value" | "ref"> &
  Data &
  El & {
    value: string;
    onText: (value: string) => void;
    lines?: number;
    mono?: boolean;
    /** What is typed here is never told to anyone. */
    hidden?: boolean;
  };

/** One line of text, a number, a date; `lines` makes it several lines. */
export function TextBox({ el, lines, mono, hidden, onText, type, ...native }: TextBoxProps) {
  const all = {
    ...native,
    className: classes("gl-input", mono && "gl-input-mono"),
    "data-gl-private": hidden ? "" : undefined,
    onChange: (event: { target: { value: string } }) => onText(event.target.value),
  };
  return (
    <span {...el} className="gl-box">
      <Frame shape="box" />
      {lines ? (
        <textarea {...(all as ComponentProps<"textarea">)} rows={lines} />
      ) : (
        <input {...all} type={type} />
      )}
    </span>
  );
}

export interface Option {
  value: string;
  name: string;
  /** One sentence on what choosing it means; seen in a list. */
  help?: ReactNode;
  /** Why it cannot be chosen, as a sentence. */
  disabled?: string | false;
}

type SelectBoxProps = Omit<ComponentProps<"select">, "onChange" | "ref"> &
  Data &
  El & { options: readonly Option[]; onText: (value: string) => void };

export const SelectBox = ({ el, options, onText, ...native }: SelectBoxProps) => (
  <span {...el} className="gl-box">
    <Frame shape="box" />
    <select {...native} className="gl-input" onChange={(event) => onText(event.target.value)}>
      {options.map(({ value, name, disabled }) => (
        <option key={value} value={value} disabled={Boolean(disabled)}>
          {disabled ? `${name} (${disabled})` : name}
        </option>
      ))}
    </select>
  </span>
);

type TickBoxProps = Omit<ComponentProps<"input">, "onChange" | "ref" | "type" | "disabled"> &
  Data &
  El & {
    /** Attributes for tests, for the whole of it. */
    data?: Data;
    onTick: (on: boolean) => void;
    /** Why it is off. It can still be reached, and says so when it is pressed. */
    disabled?: string | false;
  };

/** A box to tick, and what it means beside it. */
export const TickBox = ({ el, data, onTick, disabled, children, ...native }: TickBoxProps) => (
  <label {...data} {...el} className="gl-tick">
    <input
      type="checkbox"
      {...native}
      // Refused with the click already; asked once more, should a browser tell of a change all the same.
      onChange={(event) => {
        if (!disabled) onTick(event.target.checked);
      }}
      {...(disabled && offBecause(disabled))}
    />
    <span className="gl-tick-box">
      <Frame shape="box" />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 13l5 5L20 6" />
      </svg>
    </span>
    <span className="gl-tick-words">{children}</span>
  </label>
);
