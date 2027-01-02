// Plans a Knotenstrang: a bundle of strands that runs down one side of an area, and threads that
// leave it for things in the area. Numbers in, paths out; it knows no browser. The same input gives
// the same braid.
//
// x counts from the edge of the area on the strand's side, y from its top. For a strand on the
// right the drawing is mirrored, so nothing here knows about sides.

export type TapKind = "heading" | "row" | "frame" | "divider";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Point = readonly [number, number];
/** A point of a strand, and whether the stretch leading to it lies on top. */
export type Level = readonly [number, number, 0 | 1];

export interface Tap {
  kind: TapKind;
  box: Box;
  /** 1 to 5. Left out, the thread keeps the colour of its strand. */
  colour?: number;
  /** Whether its strand goes once around the bundle on the way. */
  wrap?: boolean;
  round?: boolean;
  /** A thread of your own: from where it leaves the column to its end. */
  path?: (from: Point, box: Box) => readonly Point[];
}

export interface Measures {
  /** Height of one step of the braid: the smaller, the denser. */
  row: number;
  /** Distance between the lanes of the bundle. */
  gap: number;
  width: number;
  /** Length and swing of a cord. */
  wave: number;
  swing: number;
  /** Length of a pointed end. */
  tip: number;
}

export const WIDE: Measures = { row: 12, gap: 7.5, width: 5.6, wave: 34, swing: 4, tip: 30 };
export const NARROW: Measures = { row: 9, gap: 4.6, width: 3.4, wave: 24, swing: 2.6, tip: 20 };

export interface Settings {
  /** Strands in the bundle at most, 3 to 6. */
  strands: number;
  seed: number;
  /** How often a strand goes around the bundle, 0 to 1. */
  loops: number;
  /** How often neighbours cross, 0 to 1. */
  crossings: number;
}

export interface Input {
  height: number;
  measures: Measures;
  settings: Settings;
  taps: readonly Tap[];
  /** What no thread may touch: text and controls. */
  obstacles?: readonly Box[];
  /** Room for end pieces at the top and bottom. */
  head?: number;
  foot?: number;
}

export interface Piece {
  strand: number;
  z: number;
  points: readonly Point[];
}

export interface Thread {
  tap: number;
  /** Further taps this thread serves. */
  also: number[];
  colour: number;
  /** -1 leaves the bundle for good, 1 is woven into it, 0 goes out and comes back. */
  direction: -1 | 0 | 1;
  /** Where it leaves the bundle: it is shown when the braid has grown to here. */
  y: number;
  points: readonly Level[];
}

export interface Dropped {
  tap: number;
  reason: "text" | "crowded" | "space";
}

export interface Plan {
  pieces: Piece[];
  /** By strand: its colour, 0 to 4, and where it begins and ends. */
  strands: { colour: number; from: number; to: number }[];
  threads: Thread[];
  dropped: Dropped[];
  /** Middle of the bundle, and where threads have left the column. */
  centre: number;
  column: number;
}

const TAU = 2 * Math.PI;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** The settings as the algorithm can take them: whatever is out of range becomes the limit. */
export function bounded({ strands, seed, loops, crossings }: Settings): Settings {
  const number = (value: number, low: number, high: number, other: number) =>
    Number.isFinite(value) ? clamp(value, low, high) : other;
  return {
    strands: Math.round(number(strands, 3, 6, 5)),
    seed: Math.round(number(seed, 0, 2 ** 31, 1)),
    loops: number(loops, 0, 1, 0.5),
    crossings: number(crossings, 0, 1, 0.6),
  };
}

/** How wide the column of the bundle is, and where its middle and its way out are. */
export function column({ gap, width }: Measures, strands: number) {
  const half = (strands * gap) / 2;
  const centre = Math.ceil(half + width * 2.5);
  const out = centre + half + width;
  /** From `out` a thread has this far to turn to its height. */
  const start = out + width * 3;
  return { centre, out, start, room: Math.ceil(start + width * 2) };
}

/** mulberry32: the same numbers every time. */
function random(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cubic(a: Point, b: Point, c: Point, d: Point, count: number): Point[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const u = 1 - t;
    const at = (k: 0 | 1) =>
      u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    return [at(0), at(1)] as const;
  });
}

function arc(cx: number, cy: number, r: number, from: number, to: number): Point[] {
  const count = Math.max(3, Math.ceil((Math.abs(to - from) * r) / 5));
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / count;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  });
}

function pen() {
  const points: [number, number, 0 | 1][] = [];
  let level: 0 | 1 = 1;
  const to = (x: number, y: number) => {
    const last = points.at(-1);
    if (!last || Math.hypot(x - last[0], y - last[1]) > 0.3) points.push([x, y, level]);
  };
  return {
    points,
    to,
    level: (next: 0 | 1) => void (level = next),
    all: (list: readonly Point[]) => {
      for (const [x, y] of list) to(x, y);
    },
    last: () => points.at(-1)!,
  };
}

/** Whether the stretch between two points enters a box (Liang and Barsky). */
export function crosses([x0, y0]: Point, [x1, y1]: Point, box: Box, margin: number): boolean {
  let [low, high] = [0, 1];
  const sides: [number, number][] = [
    [x0 - x1, x0 - (box.x - margin)],
    [x1 - x0, box.x + box.width + margin - x0],
    [y0 - y1, y0 - (box.y - margin)],
    [y1 - y0, box.y + box.height + margin - y0],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) return false;
    } else if (p < 0) low = Math.max(low, q / p);
    else high = Math.min(high, q / p);
  }
  return low < high;
}

const over = (phase: number) => (Math.round((phase - Math.PI / 2) / Math.PI) % 2 === 0 ? 1 : 0);

/** One thread around frames that stand side by side, one after the other. */
function frames(
  p: ReturnType<typeof pen>,
  boxes: readonly Box[],
  round: boolean,
  start: number,
  lane: number,
  m: Measures,
) {
  const o = m.width / 2 + 3;
  const here = () => p.last().slice(0, 2) as unknown as Point;
  boxes.forEach((box, i) => {
    const last = i === boxes.length - 1;
    const [left, top] = [box.x - o, box.y - o];
    const [right, bottom] = [box.x + box.width + o, box.y + box.height + o];
    if (round) {
      const r = box.width / 2 + o;
      const [cx, cy] = [box.x + box.width / 2, box.y + box.width / 2];
      const from = here();
      p.all(cubic(from, [cx - r, from[1]], [cx - r / 2, cy - r], [cx, cy - r], 12));
      p.all(arc(cx, cy, r, -Math.PI / 2, Math.PI * 1.35));
      p.level(0);
      p.all(arc(cx, cy, r, Math.PI * 1.35, Math.PI * (last ? 1.65 : 1.5)));
    } else {
      const r = Math.min(8, box.width / 4, box.height / 4);
      if (i === 0 && left - 26 > start) p.to(left - 26, lane);
      const from = here();
      p.all(cubic(from, [left, from[1]], [left, top], [left + 12, top], 8));
      p.all(arc(right - r, top + r, r, -Math.PI / 2, 0));
      p.all(arc(right - r, bottom - r, r, 0, Math.PI / 2));
      p.all(arc(left + r, bottom - r, r, Math.PI / 2, Math.PI));
      if (last) {
        p.to(left, top + 14);
        p.level(0);
        p.to(left, top - 11);
      } else {
        p.to(left, top + r);
        p.level(0);
        p.all(arc(left + r, top + r, r, Math.PI, Math.PI * 1.5));
        p.to(right - r, top);
      }
    }
    p.level(1);
  });
}

/** A thread from the edge of the column to its target. `lane` is the height it runs at. */
function shape(
  tap: Tap,
  lane: number,
  start: number,
  m: Measures,
  back: number | null,
  /** Further frames beside the first one, which the same thread goes around. */
  more: readonly Box[] = [],
) {
  const p = pen();
  const { box } = tap;
  p.to(start, lane);
  if (tap.path) {
    p.all(tap.path([start, lane], box));
  } else if (tap.kind === "row") {
    p.to(box.x + box.width, lane);
  } else if (tap.kind === "frame") {
    frames(p, [box, ...more], tap.round ?? false, start, lane, m);
  } else {
    const reach = tap.kind === "heading" ? clamp(box.width * 0.45, 110, 320) : box.width;
    const end = Math.max(start + m.wave, box.x + Math.min(reach, box.width));
    if (back === null) {
      const count = Math.ceil((end - start) / 5);
      for (let i = 0; i <= count; i++) {
        const x = start + ((end - start) * i) / count;
        const swing = m.swing * 0.75 * clamp((x - start) / 24, 0, 1) * clamp((end - x) / 46, 0, 1);
        p.to(x, lane + swing * Math.sin((TAU * (x - start)) / (m.wave * 1.5)));
      }
    } else {
      // A cord: out as a wave, around, and back the other way round.
      const waves = Math.max(1, Math.floor((end - start - m.swing) / m.wave));
      const turn = start + waves * m.wave;
      const phase = (x: number) => (TAU * (x - start)) / m.wave;
      const count = waves * 9;
      for (let i = 0; i <= count; i++) {
        const x = start + ((turn - start) * i) / count;
        p.level(over(phase(x)));
        p.to(x, lane - m.swing * Math.cos(phase(x)));
      }
      p.level(1);
      p.all(arc(turn, lane, m.swing, -Math.PI / 2, Math.PI / 2));
      for (let i = count; i >= 0; i--) {
        const x = start + ((turn - start) * i) / count;
        p.level(over(phase(x)) ? 0 : 1);
        p.to(x, lane + m.swing * Math.cos(phase(x)));
      }
    }
  }
  return p.points;
}

/** The height a thread runs at, above or below its target. */
function laneOf({ kind, box }: Tap, m: Measures) {
  if (kind === "heading") return box.y + box.height - m.swing - m.width;
  if (kind === "divider") return box.y + box.height / 2;
  if (kind === "row") return box.y;
  return box.y - m.width / 2 - 8;
}

/** Of two lines close to each other the stronger stays. Frames are never given up for this. */
const RANK: Record<TapKind, number> = { frame: 3, divider: 2, heading: 1, row: 0 };

interface Wanted {
  index: number;
  tap: Tap;
  lane: number;
  /** Taps beside it that share its thread. */
  also: number[];
  more: Box[];
}

/** What gets a thread: nothing that would touch text, and no two lines on top of each other. */
function choose(input: Input, start: number, dropped: Dropped[]): Wanted[] {
  const { measures: m, taps, obstacles = [], height } = input;
  const drop = (tap: number, reason: Dropped["reason"]) => void dropped.push({ tap, reason });
  // Frames side by side share one thread, from the nearest to the farthest.
  const groups: number[][] = [];
  const beside = (a: Tap, b: Tap) =>
    a.kind === "frame" && b.kind === "frame" && Math.abs(a.box.y - b.box.y) < m.row * 2;
  taps.forEach((tap, index) => {
    const group = groups.find((other) => beside(taps[other[0]!]!, tap));
    if (group) group.push(index);
    else groups.push([index]);
  });
  const clear = groups.flatMap((group) => {
    group.sort((a, b) => taps[a]!.box.x - taps[b]!.box.x);
    const [index, ...also] = group as [number, ...number[]];
    const tap = taps[index]!;
    const more = also.map((i) => taps[i]!.box);
    const lane = laneOf(tap, m);
    if (lane < (input.head ?? 0) || lane > height - (input.foot ?? 0) - m.row * 4) {
      group.forEach((i) => drop(i, "space"));
      return [];
    }
    const back = tap.kind === "row" || tap.kind === "frame" ? null : 0;
    const points = shape(tap, lane, start, m, back, more);
    const margin = m.width / 2;
    // Only what is near the thread at all: a long page has many lines of text.
    let [top, bottom, reach] = [Infinity, -Infinity, 0];
    for (const [x, y] of points) {
      top = Math.min(top, y - margin);
      bottom = Math.max(bottom, y + margin);
      reach = Math.max(reach, x + margin);
    }
    const near = obstacles.filter(
      (box) => box.y < bottom && box.y + box.height > top && box.x < reach,
    );
    const hit = points.some(
      (point, i) =>
        i > 0 &&
        near.some((box) =>
          crosses(
            points[i - 1]!.slice(0, 2) as unknown as Point,
            [point[0], point[1]],
            box,
            margin,
          ),
        ),
    );
    if (hit) group.forEach((i) => drop(i, "text"));
    return hit ? [] : [{ index, also, more, tap, lane }];
  });
  clear.sort((a, b) => a.lane - b.lane || a.index - b.index);
  const near = m.row * 9;
  const kept: Wanted[] = [];
  for (const wanted of clear) {
    const last = kept.at(-1);
    const rank = RANK[wanted.tap.kind];
    if (last && wanted.tap.kind !== "frame" && last.tap.kind !== "frame") {
      const close = wanted.lane - last.lane < (rank === 0 ? m.row * 2 : near);
      if (close && rank !== 0 && rank > RANK[last.tap.kind]) {
        const out = kept.pop()!;
        [out.index, ...out.also].forEach((i) => drop(i, "crowded"));
      } else if (close && (rank !== 0 || RANK[last.tap.kind] !== 0)) {
        [wanted.index, ...wanted.also].forEach((i) => drop(i, "crowded"));
        continue;
      }
    }
    kept.push(wanted);
  }
  return kept;
}

interface Event {
  type: "out" | "in" | "join";
  job: Job;
}

interface Job extends Wanted {
  direction: -1 | 0 | 1;
  wrap: boolean;
  exit: number;
  entry: number;
  strand: number;
}

export function plan(input: Input): Plan {
  const m = input.measures;
  const settings = bounded(input.settings);
  const roll = random(settings.seed);
  const { centre, out, start } = column(m, settings.strands);
  const head = input.head ?? 0;
  const u = m.row;
  const rows = Math.max(4, Math.floor((input.height - head - (input.foot ?? 0)) / u));
  const yr = (r: number) => head + r * u;
  const dropped: Dropped[] = [];

  // Which rows each thread takes, and whether it taps a strand, weaves one in or borrows one.
  const events: Event[][] = [];
  const still: boolean[] = [];
  const lively: boolean[] = [];
  const first = clamp(settings.strands - 1, 3, settings.strands);
  let count = first;
  let free = 1;
  const jobs: Job[] = [];
  for (const wanted of choose(input, start, dropped)) {
    const { tap, lane, index } = wanted;
    const cord = tap.kind === "heading" || tap.kind === "divider";
    const canOut = count > 2;
    const canIn = count < settings.strands;
    let direction: -1 | 0 | 1;
    if (cord && (!(canOut || canIn) || roll() < 0.7)) direction = 0;
    else if (canOut && canIn) direction = roll() < 0.5 ? -1 : 1;
    else direction = canOut ? -1 : 1;
    const wrap = tap.wrap ?? (tap.kind !== "row" && roll() < settings.loops * 1.6);
    const span = wrap ? 3 : 2;
    const at = Math.round((lane - head) / u);
    const begin = Math.max(free, direction > 0 ? at - 3 : at - span);
    const length = direction === 0 ? span + 2 : span;
    // Far below its target a thread would be a long dangling line: better none.
    if (begin + length + 1 >= rows) {
      [index, ...wanted.also].forEach((i) => dropped.push({ tap: i, reason: "space" }));
      continue;
    }
    if (begin - at > 10) {
      [index, ...wanted.also].forEach((i) => dropped.push({ tap: i, reason: "crowded" }));
      continue;
    }
    free = begin + length + 1;
    count += direction;
    const job: Job = { ...wanted, direction, wrap, exit: 0, entry: 0, strand: -1 };
    jobs.push(job);
    const add = (row: number, type: Event["type"]) => (events[row] ??= []).push({ type, job });
    if (direction > 0) {
      job.entry = yr(begin) + 3;
      add(begin, "in");
    } else {
      job.exit = yr(begin + span) - 3;
      add(begin, "out");
      if (direction === 0) {
        job.entry = yr(begin + span) + 3;
        add(begin + span, "in");
      }
    }
    for (let r = Math.max(0, begin - 1); r <= begin + length; r++) still[r] = true;
    if (tap.kind !== "row")
      for (let r = Math.max(0, begin - 3); r <= begin + length + 2; r++) lively[r] = true;
  }

  // The braid, row by row. `lanes` holds the strands from the edge inwards.
  const pieces: Piece[] = [];
  const strands: Plan["strands"] = [];
  const lanes: number[] = [];
  const place: number[] = [];
  const away: number[] = [];
  const offset = (i: number, n: number) => (i - (n - 1) / 2) * m.gap;
  const radius = m.width / 2 + 0.6;
  const piece = (strand: number, z: number, points: readonly Point[]) =>
    pieces.push({ strand, z, points: points.map(([x, y]) => [x + centre, y] as const) });
  let colours = 0;
  const born = (from: number, colour?: number) => {
    let next = colour ?? colours++ % 5;
    if (colour === undefined && strands[lanes.at(-1) ?? -1]?.colour === next) next = colours++ % 5;
    strands.push({ colour: next, from, to: Infinity });
    place.push(0);
    away.push(0);
    return strands.length - 1;
  };
  for (let i = 0; i < first; i++) {
    const strand = born(head ? -Infinity : roll() * m.tip * 1.5);
    lanes.push(strand);
    place[strand] = offset(i, first) * 0.3;
    // Under an end piece the strands come out of its middle.
    const x = place[strand]!;
    if (head)
      piece(
        strand,
        2,
        cubic([0, head / 2], [0, head * 0.75], [x, head * 0.75], [x, head + 0.5], 8),
      );
  }
  /** Once around the bundle: in front across it, around the far edge, back behind it. */
  const around = (
    strand: number,
    x: number,
    y: number,
    far: number,
    near: number,
    side: 1 | -1,
  ) => {
    const top = y + 1.25 * u;
    const middle = top + radius;
    const half = (a: number, b: number): Point[] =>
      arc(0, 0, radius, a, b).map(([cx, cy]) => [far - side * cx, middle + cy] as const);
    piece(strand, 4, cubic([x, y], [x, y + 0.55 * u], [far + side * 5, top], [far, top], 10));
    piece(
      strand,
      4,
      half(-Math.PI / 2, 0).map(([px, py]) => [px, py] as const),
    );
    piece(strand, 0, half(0, Math.PI / 2));
    const end: Point = [near, y + 2.2 * u];
    piece(
      strand,
      0,
      cubic(
        [far, middle + radius],
        [far + side * 5, middle + radius],
        [near - side * 4, y + 2.2 * u - 1.5],
        end,
        8,
      ),
    );
  };
  const between = settings.loops > 0 ? 9 / settings.loops : Infinity;
  let bind = 9 + Math.floor(roll() * between);
  const leave = out - centre;
  for (let r = 0; r < rows; r++) {
    const y = yr(r);
    const next = yr(r + 1);
    const joins: number[] = [];
    for (const { type, job } of events[r] ?? []) {
      if (type === "join") joins.push(job.strand);
      else if (type === "out") {
        const strand = lanes.pop()!;
        const n = lanes.length;
        const x = place[strand]!;
        job.strand = strand;
        const end: Point = [leave, job.exit];
        if (job.wrap && n > 1) {
          const right = offset(n - 1, n) + radius;
          around(strand, x, y, offset(0, n) - radius, right, 1);
          piece(
            strand,
            2,
            cubic([right, y + 2.2 * u], [right + 4, y + 2.35 * u], [leave - 8, job.exit], end, 9),
          );
        } else
          piece(strand, 2, cubic([x, y], [x + 1, y + u * 1.1], [leave - u, job.exit], end, 12));
        strands[strand]!.to = Infinity;
      } else {
        const colour = job.direction === 0 ? strands[job.strand]!.colour : undefined;
        const strand = born(-Infinity, job.tap.colour ? job.tap.colour - 1 : colour);
        const n = lanes.length;
        const x = offset(n, n + 1);
        const span = job.direction === 0 ? 2 : job.wrap ? 3 : 2;
        const end = yr(r + span) + 0.5;
        job.strand = strand;
        place[strand] = x;
        piece(
          strand,
          2,
          cubic([leave, job.entry], [leave - u, job.entry], [x + 1, end - u * 1.1], [x, end], 12),
        );
        (events[r + span - 1] ??= []).push({ type: "join", job: { ...job, strand } });
      }
    }
    const n = lanes.length;
    const quiet = (k: number) => {
      for (let i = 0; i < k; i++) if (still[r + i] || events[r + i]?.length) return false;
      return r + k < rows - 3;
    };
    if (r >= bind) {
      const strand = lanes[0]!;
      if (n > 1 && !away[strand] && quiet(4)) {
        const x = place[strand]!;
        const near = offset(1, n) - radius;
        away[strand] = 3;
        around(strand, x, y, offset(n - 1, n) + radius, near, -1);
        piece(
          strand,
          2,
          cubic(
            [near, y + 2.2 * u],
            [near - 3, y + 2.3 * u],
            [x, y + 2.5 * u],
            [x, y + 3 * u + 0.5],
            8,
          ),
        );
        for (let i = Math.max(0, r - 2); i <= r + 4; i++) lively[i] = true;
        bind = r + 6 + Math.floor(between * (0.6 + roll()));
      } else bind = r + 1;
    }
    const busy = lanes.map((strand) => away[strand]! > 0);
    const level = new Map<number, number>();
    const order: [number, number][] = [];
    for (let i = r % 2; i < n - 1; i += 2) order.push([i, 1]);
    for (let i = (r + 1) % 2; i < n - 1; i += 2) order.push([i, 0.3]);
    for (const [i, share] of order) {
      const chance = lively[r] ? Math.min(0.95, settings.crossings * 1.6) : settings.crossings;
      if (busy[i] || busy[i + 1] || roll() >= share * chance) continue;
      const [a, b] = [lanes[i]!, lanes[i + 1]!];
      lanes[i] = b;
      lanes[i + 1] = a;
      busy[i] = busy[i + 1] = true;
      level.set(a, i % 2 ? 1 : 3);
      level.set(b, i % 2 ? 3 : 1);
    }
    lanes.forEach((strand, i) => {
      if (away[strand]) return void away[strand]!--;
      const from = place[strand]!;
      const to = offset(i, n + joins.length);
      place[strand] = to;
      const points =
        Math.abs(from - to) < 0.05
          ? ([
              [from, y],
              [to, next + 0.5],
            ] as const)
          : cubic([from, y], [from, y + u * 0.5], [to, next - u * 0.5], [to, next + 0.5], 6);
      piece(strand, level.get(strand) ?? 2, points);
    });
    lanes.push(...joins);
  }
  const foot = input.foot ?? 0;
  for (const strand of lanes) {
    const y = yr(rows);
    if (!foot) {
      strands[strand]!.to = y - roll() * m.tip * 1.5;
      continue;
    }
    // Above an end piece they run together into its middle.
    const end = input.height - foot / 2;
    const [x, middle] = [place[strand]!, (y + end) / 2];
    piece(strand, 2, cubic([x, y], [x, middle], [0, middle], [0, end], 8));
  }

  // The threads, now that the braid says where each leaves it and in which colour.
  const threads = jobs.map((job): Thread => {
    const { tap, lane, direction, index } = job;
    const colour = strands[job.strand]!.colour;
    const y = direction > 0 ? job.entry : job.exit;
    const p = pen();
    const turn = (from: number) =>
      cubic(
        [out, from],
        [out + (start - out) / 2, from],
        [start - (start - out) / 2, lane],
        [start, lane],
        12,
      );
    p.all(turn(y));
    for (const [x, py, level] of shape(
      tap,
      lane,
      start,
      m,
      direction === 0 ? job.entry : null,
      job.more,
    )) {
      p.level(level);
      p.to(x, py);
    }
    p.level(1);
    if (direction === 0) p.all(turn(job.entry).reverse());
    return { tap: index, also: job.also, colour, direction, y, points: p.points };
  });
  return { pieces, strands, threads, dropped, centre, column: start };
}
