// Something to press.
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import type { ActionResult, ActionSpec, ControlSpec, Effect } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { useSay } from "../parts/named.tsx";

/** `primary`: the one thing to do here. `danger`: takes something away. `quiet`: no outline. */
export type ButtonLook = "plain" | "primary" | "danger" | "quiet";

type Native = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | "aria-busy"
  | "aria-disabled"
  | "aria-pressed"
  | "className"
  | "disabled"
  | "id"
  | "name"
  | "onClick"
  | "style"
  | "type"
>;

/** With an id the button is in the index of the page, and code can press it: then it says what pressing
 * does. A change ends at its preview or at an open confirmation, and tells which. */
type Press =
  | { id?: null; name?: string; effect?: Effect; onPress?: () => unknown }
  | { id: string; name: string; effect: "look" | "draft"; onPress: () => unknown }
  | { id: string; name: string; effect: "change"; onPress: () => Promise<ActionResult> };

interface Shown extends Native, Pick<ActionSpec, "by" | "call" | "asks"> {
  /** What stands on it; the name unless given. */
  children?: ReactNode;
  /** What the action is called in the index: "restart". */
  action?: string;
  look?: ButtonLook;
  /** It works on what was asked of it. Presses do nothing until then; the focus stays. */
  busy?: boolean;
  /** It is one of several, and the one that holds. */
  pressed?: boolean;
  /** Why it cannot be pressed, as a sentence. The button can still be reached. */
  disabled?: string | false;
  /** It sends the form it stands in; what the form does then is `onPress` too, for code. */
  submit?: boolean;
}

export type ButtonProps = Shown & Press;

export function Button({
  id,
  name,
  // Said by its type; without types the careful one holds.
  effect = "change",
  onPress,
  by,
  call,
  asks,
  action = "press",
  children = name,
  look = "plain",
  busy = false,
  pressed,
  disabled = false,
  submit = false,
  title,
  ...rest
}: ButtonProps) {
  const say = useSay();
  const off = busy || Boolean(disabled);
  const press = (event: MouseEvent) => {
    if (off) event.preventDefault();
    else if (!submit) void onPress?.();
  };
  const run = async (): Promise<ActionResult> => {
    const result = await onPress?.();
    return effect === "change" ? (result as ActionResult) : { ok: true };
  };
  const spec: ControlSpec | null = id
    ? {
        id,
        kind: "button",
        name: name!,
        state: busy ? "busy" : disabled ? "off" : undefined,
        disabled: disabled || (busy && say("It is still working.")) || undefined,
        actions: [{ name: action, effect, by, call, asks, run }],
      }
    : null;
  return (
    <button
      {...rest}
      {...useElement(spec)}
      type={submit ? "submit" : "button"}
      className={look === "plain" ? "gl-button" : `gl-button gl-button-${look}`}
      title={disabled || title}
      aria-disabled={off || undefined}
      aria-busy={busy || undefined}
      aria-pressed={pressed}
      onClick={press}
    >
      {look !== "quiet" && <Frame shape="box" />}
      {busy && <span className="gl-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
