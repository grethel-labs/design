// A list of texts, one a line.
import { useState } from "react";
import { Field, type FieldProps } from "../elements/controls/Field.tsx";

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

type LinesProps = Omit<FieldProps, "value" | "onChange" | "id" | "name"> & {
  id: string;
  name: string;
  value: string[];
  onChange: (value: string[]) => void;
};

/** What is typed stays as it was typed; the list is taken from it. */
export function Lines({ value, onChange, ...field }: LinesProps) {
  const [typed, setTyped] = useState(value.join("\n"));
  const same = linesOf(typed).join("\n") === value.join("\n");
  return (
    <Field
      {...field}
      lines={4}
      value={same ? typed : value.join("\n")}
      onChange={(next) => {
        setTyped(next);
        onChange(linesOf(next));
      }}
    />
  );
}
