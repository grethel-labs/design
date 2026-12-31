// The six marks, on every outline an element can have.
import { useEffect } from "react";
import { useElement, usePage, type MarkKind, type Shape } from "@grethel-labs/design/elements";

const WHY: Record<MarkKind, string> = {
  important: "Look here first.",
  edited: "Not saved yet.",
  missing: "This is still needed.",
  problem: "This port is taken.",
  new: "Added by the last update.",
  done: "Backed up today.",
};
const KINDS = Object.keys(WHY) as MarkKind[];
const SHAPES: Shape[] = ["box", "pill", "circle"];

function Part({ id, kind, shape }: { id: string; kind: MarkKind; shape: Shape }) {
  return (
    <span
      {...useElement({ id, kind: "text", name: `${kind}, ${shape}` }, { shape })}
      className={`marked marked-${shape}`}
    >
      {kind}
    </span>
  );
}

function Row({ id, kind }: { id: string; kind: MarkKind }) {
  return (
    <tr {...useElement({ id, kind: "row", name: `${kind}, row` })}>
      <th scope="row">{kind}</th>
      <td>a row</td>
    </tr>
  );
}

function Field({ id, kind }: { id: string; kind: MarkKind }) {
  const props = useElement({ id, kind: "field", name: `${kind}, field` });
  return <input {...props} aria-label={`${kind}, field`} className="marked-field" />;
}

export function Marks({ place }: { place: string }) {
  const page = usePage();
  const idOf = (kind: MarkKind, shape: string) => `${place}/${kind}/${shape}`;
  useEffect(() => {
    for (const kind of KINDS)
      for (const shape of [...SHAPES, "row", "field"])
        page.mark(`${place}/${kind}/${shape}`, kind, WHY[kind], "form");
    return () => page.clear("form");
  }, [page, place]);
  return (
    <section className="stack">
      <h2>Marks</h2>
      {KINDS.map((kind) => (
        <div key={kind} className="row marks">
          {SHAPES.map((shape) => (
            <Part key={shape} id={idOf(kind, shape)} kind={kind} shape={shape} />
          ))}
          <Field id={idOf(kind, "field")} kind={kind} />
        </div>
      ))}
      <table className="marked-rows">
        <tbody>
          {KINDS.map((kind) => (
            <Row key={kind} id={idOf(kind, "row")} kind={kind} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
