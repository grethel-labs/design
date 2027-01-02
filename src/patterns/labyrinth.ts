// A round labyrinth with exactly one way between any two places.
import type { Pattern } from "../contract/pattern.ts";
import { dice, point, short, TURN } from "./rules.ts";

interface Cell {
  ring: number;
  i: number;
  /** The wall to the ring inside, and to the next cell of the same ring, is open. */
  inwards?: boolean;
  onwards?: boolean;
}

const RINGS = [6, 8, 11, 14, 18];

export const labyrinth: Pattern = {
  name: "labyrinth",
  title: "Labyrinth",
  draw({ seed, density }) {
    const rings = RINGS[density - 1]!;
    const wide = 455 / rings;
    const middle = wide * 1.1;
    const roll = dice(seed);
    const rows: Cell[][] = [];
    let count = 6;
    for (let ring = 0; ring < rings; ring++) {
      if (ring > 0 && (TURN * (middle + ring * wide)) / count > wide * 2.1) count *= 2;
      rows.push(Array.from({ length: count }, (_, i) => ({ ring, i })));
    }
    walk(rows, roll);

    const at = (radius: number, angle: number) =>
      point(500 + radius * Math.cos(angle), 500 + radius * Math.sin(angle));
    const arc = (radius: number, from: number, to: number) =>
      `M${at(radius, from)}A${short(radius)} ${short(radius)} 0 0 1 ${at(radius, to)}`;
    const last = rows.at(-1)!;
    const gate = Math.floor(roll() * last.length);
    const walls: string[] = [];
    for (const row of rows)
      for (const { ring, i, inwards, onwards } of row) {
        const [from, to] = [(i / row.length) * TURN, ((i + 1) / row.length) * TURN];
        const radius = middle + ring * wide;
        // The first cell is open to the middle.
        if (!inwards && !(ring === 0 && i === 0)) walls.push(arc(radius, from, to));
        if (!onwards) walls.push(`M${at(radius, to)}L${at(radius + wide, to)}`);
        if (row === last && i !== gate) walls.push(arc(radius + wide, from, to));
      }
    return [{ part: "line", d: walls.join(""), width: Math.max(3, wide * 0.13) }];
  },
};

/** Goes through all cells, back where there is no new one, and opens a wall into each new one. */
function walk(rows: Cell[][], roll: () => number) {
  const ways = ({ ring, i }: Cell) => {
    const row = rows[ring]!;
    const before = row[(i - 1 + row.length) % row.length]!;
    const found: [to: Cell, open: () => void][] = [
      [row[(i + 1) % row.length]!, () => (row[i]!.onwards = true)],
      [before, () => (before.onwards = true)],
    ];
    const inner = rows[ring - 1];
    if (inner)
      found.push([
        inner[Math.floor((i * inner.length) / row.length)]!,
        () => (row[i]!.inwards = true),
      ]);
    const outer = rows[ring + 1] ?? [];
    const each = outer.length / row.length;
    for (const cell of outer.slice(i * each, (i + 1) * each))
      found.push([cell, () => (cell.inwards = true)]);
    return found;
  };
  const way = [rows[0]![0]!];
  const seen = new Set(way);
  while (way.length > 0) {
    const open = ways(way.at(-1)!).filter(([to]) => !seen.has(to));
    if (open.length === 0) {
      way.pop();
      continue;
    }
    const [to, through] = open[Math.floor(roll() * open.length)]!;
    through();
    seen.add(to);
    way.push(to);
  }
}
