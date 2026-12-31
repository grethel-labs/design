// A way to somewhere else: inside the app (`to`), or outside of it (`href`, in a new tab).
import type { ReactNode } from "react";
import type { ActionResult, ControlSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { Icon, type IconName } from "../parts/Icon.tsx";
import { classes, useSay, type Data, type Named } from "../parts/named.tsx";
import type { ButtonLook } from "./Button.tsx";
import { NOWHERE, useWay } from "./way.ts";

type Where = { to: string; href?: undefined } | { href: string; to?: undefined };

export type LinkProps = Named &
  Data &
  Where & {
    /** `text` inside a sentence, `alone` as a line of its own, large enough for a finger; the others look
     * like a button. */
    look?: "text" | "alone" | ButtonLook;
    small?: boolean;
    icon?: IconName;
    /** Before it is followed: close what is open. */
    onOpen?: () => void;
    children?: ReactNode;
  };

/** What another page may be. A link can come from data, and `javascript:` is code. */
const OUTSIDE = /^(https?|mailto|tel):/i;

export function Link(props: LinkProps) {
  const { id, name, to, href, look = "text", small = false, icon, onOpen, ...rest } = props;
  const { children = name, ...data } = rest;
  const say = useSay();
  const way = useWay();
  const inside = to === undefined ? null : way(to, onOpen);
  const safe = href !== undefined && OUTSIDE.test(href);
  const leave = async (): Promise<ActionResult> => {
    if (!safe) return { ok: false, reason: say(NOWHERE) };
    onOpen?.();
    window.open(href, "_blank", "noopener,noreferrer");
    return { ok: true };
  };
  const spec: ControlSpec | null = id
    ? {
        id,
        kind: "link",
        name,
        actions: [{ name: "open", effect: "look", run: inside?.open ?? leave }],
      }
    : null;
  const outside = {
    href: safe ? href : undefined,
    target: "_blank",
    rel: "noopener noreferrer",
    onClick: safe ? onOpen : undefined,
  };
  const words = look === "text" || look === "alone";
  return (
    <a
      {...data}
      {...useElement(spec, { shape: "box" })}
      {...(inside?.link ?? outside)}
      className={
        words
          ? classes("gl-link", look === "alone" && "gl-link-alone")
          : classes(
              "gl-button",
              look !== "plain" && `gl-button-${look}`,
              small && "gl-button-small",
            )
      }
    >
      {!words && look !== "quiet" && <Frame shape="box" />}
      {icon && <Icon name={icon} size={small ? 14 : 16} />}
      {children}
    </a>
  );
}
