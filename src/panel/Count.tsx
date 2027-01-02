// What is not shown because it is too much, and how much there is.
import { useSay } from "../elements/parts/named.tsx";
import { Text } from "../elements/parts/Text.tsx";
import type { Cut } from "./check.ts";

const WHAT = {
  parts: "Parts shown:",
  values: "Values shown:",
  columns: "Columns shown:",
  buttons: "Buttons shown:",
  rows: "Rows shown:",
  stations: "Rows in the drawing:",
};

export function Count(props: { id: string } & Omit<Cut, "what"> & { what: keyof typeof WHAT }) {
  const { id, what, shown, of } = props;
  const say = useSay();
  const text = `${say(WHAT[what])} ${shown} ${say("of")} ${of}`;
  return (
    <Text id={id} name={text} quiet>
      {text}
    </Text>
  );
}
