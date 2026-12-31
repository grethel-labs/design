// An area with a theme. Areas can stand inside each other.
import type { ReactNode } from "react";
import type { Scheme, Theme } from "../contract/theme.ts";

export interface DesignProps {
  /** A theme from its own entry, or its name when it draws nothing. Load its style sheet too. */
  theme: Theme | string;
  /** Light or dark. Left out, the area follows the one around it. */
  scheme?: Scheme;
  children: ReactNode;
}

export function Design({ theme, scheme, children }: DesignProps) {
  return (
    <div data-gl-theme={typeof theme === "string" ? theme : theme.name} data-gl-scheme={scheme}>
      {children}
    </div>
  );
}
