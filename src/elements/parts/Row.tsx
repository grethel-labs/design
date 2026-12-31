// One thing in a list.
import type { ReactNode } from "react";
import { Inside } from "../contract/Page.tsx";
import type { ElementState } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import type { Data } from "./named.tsx";

export type RowProps = Data & {
  id: string;
  name: string;
  state?: ElementState;
  children: ReactNode;
};

export function Row({ id, name, state, children, ...data }: RowProps) {
  const el = useElement({ id, kind: "row", name, state });
  return (
    <li {...data} {...el} className="gl-row">
      <Frame shape="row" />
      <Inside of={id}>{children}</Inside>
    </li>
  );
}
