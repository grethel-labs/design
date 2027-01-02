// The same values as a table, made only when someone opens it.
import { useState } from "react";
import type { Course, TrendPoint } from "./course.ts";
import { useTell } from "./words.ts";

interface TrendTableProps {
  name: string;
  points: readonly TrendPoint[];
  told: Course;
  full: (value: number) => string;
}

export function TrendTable({ name, points, told, full }: TrendTableProps) {
  const tell = useTell();
  const [open, setOpen] = useState(false);
  return (
    <details className="gl-trend-table" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{tell("As a table")}</summary>
      {open && (
        // It scrolls, and the keyboard has to reach it for that.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div tabIndex={0} role="region" aria-label={tell("{name} as a table", { name })}>
          <table>
            <thead>
              <tr>
                <th scope="col">{tell("Time")}</th>
                <th scope="col">{tell("Value")}</th>
              </tr>
            </thead>
            <tbody>
              {points
                .map(({ at }, i) => (
                  <tr key={i}>
                    <th scope="row">{at}</th>
                    <td>
                      <bdi>{told.values[i] === null ? tell("no data") : full(told.values[i]!)}</bdi>
                    </td>
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
