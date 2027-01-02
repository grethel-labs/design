// The Knotenstrang around a part of a page, and the taps its threads run to. It only decorates,
// unless `navigate` names the buttons that lead to the headings.
import { useEffect, useRef, type ReactNode } from "react";
import { strand, type StrandOptions, type TapElement } from "../../paint/strand/strand.ts";
import type { Tap as Planned, TapKind } from "../../paint/strand/plan.ts";

export type StrandProps = StrandOptions & { className?: string; children: ReactNode };

export function Strand({ className, children, ...options }: StrandProps) {
  const area = useRef<HTMLDivElement>(null);
  const handle = useRef<ReturnType<typeof strand>>(null);
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    handle.current = strand(area.current!, latest.current);
    return () => handle.current!.destroy();
  }, []);
  // Compared as text, so that an object written in place does not draw anew at every render.
  const key = JSON.stringify(options);
  useEffect(() => handle.current?.update(latest.current), [key]);
  return (
    <div ref={area} className={className}>
      {children}
    </div>
  );
}

export interface TapProps {
  as: TapKind;
  /** 1 to 5. */
  colour?: number;
  wrap?: boolean;
  round?: boolean;
  path?: Planned["path"];
  children?: ReactNode;
}

export function Tap({ as, colour, wrap, round, path, children }: TapProps) {
  return (
    <div
      ref={(node: TapElement | null) => {
        if (node) node.glTapPath = path;
      }}
      data-gl-tap={as}
      data-gl-colour={colour}
      data-gl-wrap={wrap}
      data-gl-round={round}
    >
      {children}
    </div>
  );
}
