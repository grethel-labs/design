// The one hook every visible part goes through: it enters what the part says about itself into the
// register of the page and gives back the props for its DOM node.
import { useCallback, useContext, useLayoutEffect, useRef } from "react";
import { known, Place } from "./Page.tsx";
import type { AnySpec, ElementKind, Shape } from "./types.ts";

const SHAPES: Partial<Record<ElementKind, Shape>> = { row: "row", switch: "pill" };

export interface ElementProps {
  ref: (node: Element | null) => (() => void) | undefined;
  "data-el": string;
  "data-kind": ElementKind;
  "data-shape": Shape;
}

/** `shape` is the outline the part is drawn with; its mark takes the same one. Without a spec
 * (a part that has no id, a dialog that is closed) nothing enters the page, and none is needed. */
export function useElement(spec: AnySpec, look?: { shape?: Shape }): ElementProps;
export function useElement(spec: AnySpec | null, look?: { shape?: Shape }): Partial<ElementProps>;
export function useElement(
  spec: AnySpec | null,
  { shape }: { shape?: Shape } = {},
): Partial<ElementProps> {
  const around = useContext(Place);
  const place = spec ? known(around) : around;
  // The node and what the page was told about it last.
  const at = useRef<{ node: Element; said: AnySpec } | null>(null);
  const ref = useCallback(
    (node: Element | null) => {
      if (!node || !spec || !place) return undefined;
      at.current = { node, said: spec };
      const leave = place.page.enter(spec, place.parent, node);
      return () => {
        at.current = null;
        leave();
      };
    },
    // Only another id is another element. What else is new about it is told below, without leaving
    // the page and entering it again, which the dependencies the rule asks for would do.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [place?.page, place?.parent, spec?.id],
  );
  // After every render: what is new about it, and its marks if React wrote over them.
  useLayoutEffect(() => {
    const now = at.current;
    if (!spec || !now || now.said === spec) return;
    now.said = spec;
    place!.page.update(spec, now.node);
  });
  if (!spec) return {};
  return {
    ref,
    "data-el": spec.id,
    "data-kind": spec.kind,
    "data-shape": shape ?? SHAPES[spec.kind] ?? "box",
  };
}
