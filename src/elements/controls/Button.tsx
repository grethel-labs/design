// Something to press.
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { Frame } from "../Frame.tsx";

/** `primary`: the one thing to do here. `danger`: takes something away. `quiet`: no outline. */
export type ButtonLook = "plain" | "primary" | "danger" | "quiet";

type Native = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | "aria-busy"
  | "aria-disabled"
  | "aria-pressed"
  | "className"
  | "disabled"
  | "onClick"
  | "style"
  | "type"
>;

export interface ButtonProps extends Native {
  children: ReactNode;
  look?: ButtonLook;
  onPress?: () => unknown;
  /** It works on what was asked of it. Presses do nothing until then; the focus stays. */
  busy?: boolean;
  /** It is one of several, and the one that holds. */
  pressed?: boolean;
  /** Why it cannot be pressed, as a sentence. The button can still be reached. */
  disabled?: string | false;
  /** It sends the form it stands in. */
  submit?: boolean;
}

export function Button({
  children,
  look = "plain",
  onPress,
  busy = false,
  pressed,
  disabled = false,
  submit = false,
  title,
  ...rest
}: ButtonProps) {
  const off = busy || Boolean(disabled);
  const press = (event: MouseEvent) => {
    if (off) event.preventDefault();
    else onPress?.();
  };
  return (
    <button
      {...rest}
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
