// Rings around a middle, each with one figure that is repeated all the way round.
import type { Pattern } from "../contract/pattern.ts";
import { dice, point, short, TURN } from "./rules.ts";

const FOLDS = [6, 8, 12, 16, 20];
const RINGS = [5, 6, 7, 8, 9];
const REACH = 480;

const circle = (x: number, y: number, radius: number) => {
  const half = (to: number) => `A${short(radius)} ${short(radius)} 0 1 1 ${point(to, y)}`;
  return `M${point(x + radius, y)}${half(x - radius)}${half(x + radius)}`;
};

/** Where a figure stands: between two rings, at an angle, `step` wide. */
interface Place {
  inner: number;
  outer: number;
  angle: number;
  step: number;
}
type Figure = (place: Place) => string;

/** Turns what is written along the x axis to its angle. */
const turned =
  ({ angle }: Place) =>
  (x: number, y: number) => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return point(500 + x * cos - y * sin, 500 + x * sin + y * cos);
  };

const petal: Figure = (place) => {
  const { inner, outer, step } = place;
  const at = turned(place);
  const high = outer - inner;
  const wide = ((inner + outer) / 4) * step * 1.1;
  const [near, far] = [inner + high * 0.35, outer - high * 0.25];
  return (
    `M${at(inner, 0)}C${at(near, wide)} ${at(far, wide * 0.7)} ${at(outer, 0)}` +
    `C${at(far, -wide * 0.7)} ${at(near, -wide)} ${at(inner, 0)}`
  );
};
const leaf: Figure = (place) => {
  const at = turned(place);
  const vein = (place.outer - place.inner) * 0.2;
  return `${petal(place)}M${at(place.inner + vein, 0)}L${at(place.outer - vein, 0)}`;
};
const arch: Figure = (place) => {
  const { inner, outer, step } = place;
  const at = turned(place);
  const [x, y] = [inner * Math.cos(step / 2), inner * Math.sin(step / 2)];
  return `M${at(x, -y)}Q${at(outer * 1.06 + (outer - inner) * 0.5, 0)} ${at(x, y)}`;
};
const star: Figure = (place) => {
  const { inner, outer, step } = place;
  const at = turned(place);
  const [x, y] = [outer * Math.cos(step / 2), outer * Math.sin(step / 2)];
  return `M${at(x, -y)}L${at(inner, 0)} ${at(x, y)}`;
};
const ball: Figure = ({ inner, outer, angle, step }) => {
  const middle = (inner + outer) / 2;
  const radius = Math.min((outer - inner) / 2, middle * Math.sin(step / 2));
  return circle(500 + middle * Math.cos(angle), 500 + middle * Math.sin(angle), radius);
};
const FIGURES = [petal, arch, star, ball, leaf];

export const mandala: Pattern = {
  name: "mandala",
  title: "Mandala",
  draw({ seed, density }) {
    const roll = dice(seed);
    const rings = RINGS[density - 1]!;
    const edges = [0.05];
    for (let ring = 0; ring < rings; ring++) edges.push(edges[ring]! + 0.7 + roll() * 0.6);
    const radius = (ring: number) => (edges[ring]! / edges[rings]!) * REACH;
    const parts: string[] = [];
    let last: Figure | undefined;
    for (let ring = 0; ring < rings; ring++) {
      const count = FOLDS[density - 1]! * (ring > rings / 2 && roll() < 0.6 ? 2 : 1);
      // Never the same figure in two rings beside each other.
      const others = FIGURES.filter((figure) => figure !== last);
      const figure = others[Math.floor(roll() * others.length)]!;
      last = figure;
      const step = TURN / count;
      const [inner, outer] = [radius(ring), radius(ring + 1)];
      parts.push(circle(500, 500, outer));
      for (let i = 0; i < count; i++)
        parts.push(figure({ inner, outer, step, angle: (i + (ring % 2) / 2) * step }));
    }
    return [{ part: "line", d: parts.join(""), width: 3 }];
  },
};
