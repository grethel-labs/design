// An area with a theme. Areas can stand inside each other.
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { palette, type Chosen } from "../contract/palette.ts";
import type { Scheme, Theme } from "../contract/theme.ts";
import { paint, type Root } from "../paint/paint.ts";
import { Area, useWear } from "./area.ts";

export interface DesignProps {
  /** A theme from its own entry, or its name when it draws nothing. Load its style sheet too. */
  theme: Theme | string;
  /** Light or dark. Left out, the area follows the one around it. */
  scheme?: Scheme;
  /** Other colours than those of the theme: one for all of it, or some by their names. What cannot be read
   * is moved to the nearest tone that can. Left out, the area follows the one around it; `null` is for the
   * colours of the theme. */
  colours?: Chosen | null;
  /** It is the whole page: the theme stands on `<html>`, so the page around the app has it too. */
  page?: boolean;
  children: ReactNode;
}

export function Design({ theme, scheme, colours, page, children }: DesignProps) {
  const area = useRef<HTMLDivElement>(null);
  const around = useContext(Area);
  const own = typeof theme === "string" ? undefined : theme.colours;
  if (colours && !own)
    throw new Error("<Design colours> needs a theme that says its colours, not only its name.");
  const chosen = (colours === undefined ? around?.chosen : colours) || null;
  // An object written into the JSX is a new one every time; what counts is what is in it.
  const key = JSON.stringify(chosen);
  const standing = useMemo(() => {
    if (!own) return null;
    const given = JSON.parse(key) as Chosen | null;
    const now = given === null ? own : palette(own, given).colours;
    return { theme: theme as Theme, chosen: given, colours: now };
  }, [theme, own, key]);

  useWear(
    () => (page ? document.documentElement : area.current),
    standing?.chosen ? standing.colours : null,
  );
  const name = typeof theme === "string" ? theme : theme.name;
  useLayoutEffect(() => {
    if (!page) return undefined;
    const { dataset } = document.documentElement;
    dataset.glTheme = name;
    if (scheme) dataset.glScheme = scheme;
    return () => {
      delete dataset.glTheme;
      delete dataset.glScheme;
    };
  }, [page, name, scheme]);
  useEffect(() => {
    if (typeof theme === "string") return undefined;
    return paint(theme, (area.current?.getRootNode() as Root | undefined) ?? document);
  }, [theme]);

  return (
    <Area value={standing}>
      {page ? (
        children
      ) : (
        <div ref={area} data-gl-theme={name} data-gl-scheme={scheme}>
          {children}
        </div>
      )}
    </Area>
  );
}
