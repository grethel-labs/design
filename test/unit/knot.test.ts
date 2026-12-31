import { expect, test } from "@playwright/test";
import { interlace, labyrinth } from "../../src/themes/knot/pictures.mjs";

test("every cell of the labyrinth can be reached, and the way in is long", () => {
  const options = { seed: 29926, ...SAMPLE };
  const maze = labyrinth(options);
  expect(maze.cells).toBeGreaterThan(80);
  expect(maze.steps).toBeGreaterThan(20);
  expect(labyrinth(options)).toEqual(maze);
});

const SAMPLE = { inner: 26, rings: 6, width: 18, centre: 150 };

/** Points on a path of lines and of arcs around the middle, about one unit apart. */
function points(path: string): [number, number][] {
  const out: [number, number][] = [];
  let [x, y] = [0, 0];
  for (const [, kind, rest] of path.matchAll(/([MLA])([^MLA]*)/g)) {
    const numbers = rest!.trim().split(" ").map(Number);
    const [nx, ny] = numbers.slice(-2) as [number, number];
    if (kind === "L") {
      const count = Math.ceil(Math.hypot(nx - x, ny - y));
      for (let i = 0; i <= count; i++)
        out.push([x + ((nx - x) * i) / (count || 1), y + ((ny - y) * i) / (count || 1)]);
    } else if (kind === "A") {
      const [r, , , , sweep] = numbers as [number, number, number, number, number];
      const from = Math.atan2(y - 150, x - 150);
      let angle = Math.atan2(ny - 150, nx - 150) - from;
      if (sweep === 1 && angle < 0) angle += 2 * Math.PI;
      if (sweep === 0 && angle > 0) angle -= 2 * Math.PI;
      expect(numbers[3], "the flag for more than half a turn").toBe(
        Math.abs(angle) > Math.PI ? 1 : 0,
      );
      const count = Math.ceil(Math.abs(angle) * r);
      for (let i = 0; i <= count; i++) {
        const a = from + (angle * i) / count;
        out.push([150 + r * Math.cos(a), 150 + r * Math.sin(a)]);
      }
    }
    [x, y] = [nx, ny];
  }
  return out;
}

test("the way never comes near a wall and never runs back", () => {
  for (const seed of [29926, ...Array.from({ length: 20 }, (_, i) => i + 1)]) {
    const { walls, way } = labyrinth({ seed, ...SAMPLE });
    const wall = points(walls);
    const steps = points(way);
    let nearest = Infinity;
    for (const [x, y] of steps)
      for (const [a, b] of wall) nearest = Math.min(nearest, (x - a) ** 2 + (y - b) ** 2);
    expect(Math.sqrt(nearest), `seed ${seed}`).toBeGreaterThan(6);
    // Running back shows as the same place twice, with a detour between.
    const seen = new Map<string, number>();
    const twice = steps.filter(([x, y], i) => {
      const place = `${Math.round(x)} ${Math.round(y)}`;
      const before = seen.get(place) ?? i;
      seen.set(place, i);
      return i - before > 5;
    });
    expect(twice, `seed ${seed}`).toEqual([]);
  }
});

test("a band whose corners fall between two strands is refused", () => {
  const block = (side: number) => (x: number, y: number) => x >= 0 && y >= 0 && x < side && y < 2;
  expect(() => interlace(8, block(3), 10)).toThrow(/corner/);
  expect(interlace(8, block(4), 10)).toMatch(/^M[\d.LMQ -]+$/);
});
