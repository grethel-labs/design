// An area with a theme. Areas can stand inside each other.
import { useEffect, useRef, type ReactNode } from "react";
import type { Scheme, Theme } from "../contract/theme.ts";
import { paint, type Root } from "../paint/paint.ts";

export interface DesignProps {
  /** A theme from its own entry, or its name when it draws nothing. Load its style sheet too. */
  theme: Theme | string;
  /** Light or dark. Left out, the area follows the one around it. */
  scheme?: Scheme;
  children: ReactNode;
}

export function Design({ theme, scheme, children }: DesignProps) {
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (typeof theme === "string") return undefined;
    return paint(theme, area.current!.getRootNode() as Root);
  }, [theme]);
  return (
    <div
      ref={area}
      data-gl-theme={typeof theme === "string" ? theme : theme.name}
      data-gl-scheme={scheme}
    >
      {children}
    </div>
  );
}
