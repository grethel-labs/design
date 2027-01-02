// A round plait: strands that go over and under each other in turn, and here and there turn back.
import type { Pattern, PatternStroke } from "../contract/pattern.ts";
import { dice, point, TURN } from "./rules.ts";

const ROWS = [4, 5, 6, 8, 10];
const INNER = [150, 140, 130, 110, 90];
const FOLDS = [6, 6, 8, 8, 10];
const OUTER = 480;

type Two = readonly [x: number, y: number];

export const plait: Pattern = {
  name: "plait",
  title: "Plait",
  draw({ seed, density }) {
    const roll = dice(seed);
    const [rows, inner, folds] = [ROWS, INNER, FOLDS].map((list) => list[density - 1]!) as [
      number,
      number,
      number,
    ];
    const cell = (OUTER - inner) / rows;
    const round = (TURN * (inner + OUTER)) / 2;
    const each = Math.max(2, 2 * Math.round(round / cell / folds / 2));
    const columns = each * folds;
    /** The grid bent into a ring. */
    const bent = (x: number, y: number) => {
      const angle = (x / columns) * TURN;
      const radius = inner + y * cell;
      return point(500 + radius * Math.cos(angle), 500 + radius * Math.sin(angle));
    };
    /** A strand around the crossing x, y: from one place beside it to another, drawn towards a third. */
    const strand = (x: number, y: number, from: Two, by: Two, to: Two, pieces = 8) => {
      const points = Array.from({ length: pieces + 1 }, (_, i) => {
        const t = i / pieces;
        const along = (axis: 0 | 1) =>
          (1 - t) ** 2 * from[axis] + 2 * (1 - t) * t * by[axis] + t ** 2 * to[axis];
        return bent(x + along(0), y + along(1));
      });
      return `M${points[0]}L${points.slice(1).join(" ")}`;
    };

    // Where two strands turn back instead of crossing: the same in every fold, so the plait stays whole.
    const turns = new Map<string, "along" | "across">();
    for (let x = 0; x < each; x++)
      for (let y = 1; y < rows; y++) {
        if ((x + y) % 2 !== 0) continue;
        const rolled = roll();
        if (rolled < 0.28) turns.set(`${x},${y}`, rolled < 0.15 ? "along" : "across");
      }

    const [all, gaps, over]: [string[], string[], string[]] = [[], [], []];
    const h = 0.5;
    for (let x = 0; x < columns; x++)
      for (let y = 0; y <= rows; y++) {
        if ((x + y) % 2 !== 0) continue;
        const turn = turns.get(`${x % each},${y}`);
        if (y === 0) all.push(strand(x, y, [-h, h], [0, -0.14], [h, h]));
        else if (y === rows) all.push(strand(x, y, [-h, -h], [0, 0.14], [h, -h]));
        else if (turn === "along")
          all.push(
            strand(x, y, [-h, h], [0, 0.02], [h, h]),
            strand(x, y, [-h, -h], [0, -0.02], [h, -h]),
          );
        else if (turn === "across")
          all.push(
            strand(x, y, [-h, -h], [-0.02, 0], [-h, h]),
            strand(x, y, [h, -h], [0.02, 0], [h, h]),
          );
        else {
          const way = x % 2 === 0 ? -1 : 1;
          const upper = (reach: number) =>
            strand(x, y, [-reach, way * reach], [0, 0], [reach, -way * reach], 2);
          all.push(
            strand(x, y, [-h, -h], [0, 0], [h, h], 2),
            strand(x, y, [-h, h], [0, 0], [h, -h], 2),
          );
          gaps.push(upper(0.24));
          over.push(upper(h));
        }
      }
    const width = cell * 0.36;
    /** A strand is two lines: drawn wide, and its middle taken away. */
    const hollow = (d: string): PatternStroke[] => [
      { part: "line", d, width },
      { part: "cut", d, width: width / 2 },
    ];
    return [
      ...hollow(all.join("")),
      { part: "cut", d: gaps.join("") || "M0 0", width: width * 1.7, blunt: true },
      ...hollow(over.join("") || "M0 0"),
    ];
  },
};
