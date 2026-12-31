// The pictures of the theme `knot`: knotwork, a triquetra and a labyrinth, drawn from a few rules.
// The labyrinth follows the seeded patterns of grethel-labs/tabletop (Apache-2.0).

const TURN = 2 * Math.PI;
const round = (value) => String(Math.round(value * 10) / 10);
const point = (x, y) => `${round(x)} ${round(y)}`;
const svg = (size, body, style = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" id="k" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${style}${body}</svg>\n`;
const line = (d, colour, width, more = "") =>
  `<path fill="none" stroke="${colour}" stroke-width="${width}"${more} d="${d}"/>`;

/**
 * Knotwork on a grid. `inside(x, y)` says which cells belong to the band. Where x + y is odd two
 * strands meet: with four cells around they cross, with two they turn at the edge. The lower strand
 * is cut at a crossing, so no mask is needed.
 */
export function interlace(size, inside, cell) {
  const parts = [];
  const at = (x, y) => point(x * cell, y * cell);
  const straight = (a, b, c, d) => parts.push(`M${at(a, b)}L${at(c, d)}`);
  const [half, gap] = [0.53, 0.3];
  for (let x = 0; x <= size; x++)
    for (let y = 0; y <= size; y++) {
      if ((x + y) % 2 === 0) continue;
      const [nw, ne, sw, se] = [
        inside(x - 1, y - 1),
        inside(x, y - 1),
        inside(x - 1, y),
        inside(x, y),
      ];
      const count = [nw, ne, sw, se].filter(Boolean).length;
      const turn = (a, b, c, d) =>
        parts.push(
          `M${at(x + a / 2, y + b / 2)}Q${at(x + (a + c) * 0.08, y + (b + d) * 0.08)} ${at(x + c / 2, y + d / 2)}`,
        );
      if (count === 4) {
        const s = x % 2 === 0 ? 1 : -1;
        straight(x - half, y - half * s, x + half, y + half * s);
        straight(x - half, y + half * s, x - gap, y + gap * s);
        straight(x + gap, y - gap * s, x + half, y - half * s);
      } else if (count === 2) {
        if (sw && se) turn(-1, 1, 1, 1);
        else if (nw && ne) turn(-1, -1, 1, -1);
        else if (ne && se) turn(1, -1, 1, 1);
        else turn(-1, -1, -1, 1);
      } else if (count > 0)
        throw new Error(`The band has a corner between two strands at ${x}, ${y}.`);
    }
  return parts.join("");
}

/** Three arcs, each over one neighbour and under the other. */
export function triquetra(scale, cx, cy) {
  const radius = 1.27;
  const reach = Math.sqrt(radius ** 2 - 0.75);
  const arcs = [0, 1, 2].map((i) => {
    const angle = -Math.PI / 2 - (i * TURN) / 3;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    const from = (distance, direction) => {
      const [px, py] = [distance * Math.cos(direction) - x, distance * Math.sin(direction) - y];
      const turned = Math.atan2(py, px) - (angle + Math.PI);
      return Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned)));
    };
    const at = (t) =>
      point(
        cx + (x + radius * Math.cos(angle + Math.PI + t)) * scale,
        cy - (y + radius * Math.sin(angle + Math.PI + t)) * scale,
      );
    const tip = from(0.5 + reach, angle + Math.PI / 3);
    const crossing = from(reach - 0.5, angle + TURN / 3);
    const r = round(radius * scale);
    const arc = (a, b) => [`M${at(a)}`, `A${r} ${r} 0 0 0 ${at(b)}`];
    return { first: arc(-tip, crossing - 0.3), last: arc(crossing + 0.3, tip) };
  });
  return arcs.map(({ last }, i) => last.join("") + arcs[(i + 1) % 3].first[1]).join("");
}

/** mulberry32: the same numbers every time. */
function random(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A round labyrinth with exactly one way between any two cells, and its longest way in. */
export function labyrinth({ seed, inner, rings, width, centre }) {
  const next = random(seed);
  const rows = [];
  let count = Math.max(6, Math.round((TURN * inner) / (width * 1.5)));
  for (let ring = 0; ring < rings; ring++) {
    if (ring > 0 && (TURN * (inner + ring * width)) / count > width * 2.1) count *= 2;
    rows.push(Array.from({ length: count }, (_, i) => ({ ring, i, in: false, on: false })));
  }
  // Each neighbour with the cell and the wall that lies between: `in` towards the middle, `on`
  // towards the next cell of the ring.
  const around = (cell) => {
    const row = rows[cell.ring];
    const before = row[(cell.i - 1 + row.length) % row.length];
    const out = [
      [row[(cell.i + 1) % row.length], cell, "on"],
      [before, before, "on"],
    ];
    const below = rows[cell.ring - 1];
    if (below) out.push([below[Math.floor((cell.i * below.length) / row.length)], cell, "in"]);
    const above = rows[cell.ring + 1];
    if (above) {
      const each = above.length / row.length;
      for (let j = 0; j < each; j++)
        out.push([above[cell.i * each + j], above[cell.i * each + j], "in"]);
    }
    return out;
  };
  const start = rows[0][0];
  const from = new Map([[start, null]]);
  const stack = [start];
  while (stack.length > 0) {
    const cell = stack.at(-1);
    const free = around(cell).filter(([to]) => !from.has(to));
    if (free.length === 0) {
      stack.pop();
      continue;
    }
    const [to, owner, wall] = free[Math.floor(next() * free.length)];
    owner[wall] = true;
    from.set(to, cell);
    stack.push(to);
  }
  const back = (cell) => {
    const way = [];
    for (let at = cell; at; at = from.get(at)) way.push(at);
    return way;
  };
  const way = rows
    .at(-1)
    .map(back)
    .reduce((a, b) => (b.length > a.length ? b : a));
  const gate = way[0];

  const at = (r, angle) => point(centre + r * Math.cos(angle), centre + r * Math.sin(angle));
  const angleOf = (cell, side) => ((cell.i + side) / rows[cell.ring].length) * TURN;
  const bow = (r, a, b) => `M${at(r, a)}A${round(r)} ${round(r)} 0 0 1 ${at(r, b)}`;
  let walls = "";
  for (const cell of rows.flat()) {
    const r = inner + cell.ring * width;
    const [a, b] = [angleOf(cell, 0), angleOf(cell, 1)];
    if (!cell.in && cell !== start) walls += bow(r, a, b);
    if (!cell.on) walls += `M${at(r, b)}L${at(r + width, b)}`;
    if (cell.ring === rings - 1 && cell !== gate) walls += bow(r + width, a, b);
  }
  let angle = angleOf(gate, 0.5);
  let path = `M${at(inner + (rings + 0.6) * width, angle)}L${at(inner + (rings - 0.5) * width, angle)}`;
  // How far it has gone round on this ring. Drawn as one arc when it leaves the ring: one per cell
  // could turn back where it came in beside the middle of a cell.
  let turned = 0;
  way.forEach((cell, i) => {
    const r = inner + (cell.ring + 0.5) * width;
    const ahead = way[i + 1];
    // Going outwards the ways part, so the next cell says where; otherwise the middle of this one.
    const to = angleOf(ahead && ahead.ring > cell.ring ? ahead : cell, 0.5);
    const now = angle + turned;
    turned += Math.atan2(Math.sin(to - now), Math.cos(to - now));
    if (ahead?.ring === cell.ring) return;
    if (Math.abs(turned) > 1e-6)
      path += `A${round(r)} ${round(r)} 0 ${Math.abs(turned) > Math.PI ? 1 : 0} ${turned > 0 ? 1 : 0} ${at(r, to)}`;
    angle = to;
    turned = 0;
    if (ahead) path += `L${at(inner + (ahead.ring + 0.5) * width, angle)}`;
  });
  return { walls, way: `${path}L${point(centre, centre)}`, steps: way.length, cells: from.size };
}

const CELL = 10;
const FRAME = 12;
const CARD = 20;

/** All files of the theme, by name. */
export function pictures({ colours }) {
  const inFrame = (x, y) => {
    const edge = Math.min(x, y, FRAME - 1 - x, FRAME - 1 - y);
    return edge >= 0 && edge < 3;
  };
  const inCorner = (x, y) => {
    const [a, b] = [Math.min(x, CARD - 1 - x), Math.min(y, CARD - 1 - y)];
    return a >= 0 && b >= 0 && ((a < 8 && b < 2) || (b < 8 && a < 2));
  };
  const band = interlace(FRAME, inFrame, CELL);
  const corners = interlace(CARD, inCorner, CELL);
  const rails = [5, 15, 185, 195].map((p) => `M80 ${p}H120M${p} 80V120`).join("");
  const maze = labyrinth({ seed: 29926, inner: 26, rings: 6, width: 18, centre: 150 });
  const files = {};
  for (const scheme of ["light", "dark"]) {
    const [accent, fg] = [colours.accent[scheme], colours.fg[scheme]];
    const walls = line(maze.walls, accent, 2.6, ' stroke-linecap="round"');
    const way = (more = "") =>
      line(
        maze.way,
        fg,
        6,
        ` stroke-linecap="round" stroke-linejoin="round" pathLength="100"${more}`,
      );
    files[`band-${scheme}`] = svg(FRAME * CELL, line(band, accent, 4.8));
    files[`corners-${scheme}`] = svg(
      CARD * CELL,
      line(corners, accent, 4.8) + line(rails, accent, 1.6),
    );
    files[`triquetra-${scheme}`] = svg(100, line(triquetra(29, 50, 59), accent, 10.5));
    files[`labyrinth-${scheme}`] = svg(300, walls);
    files[`way-${scheme}`] = svg(300, walls + way());
    files[`walk-${scheme}`] = svg(
      300,
      walls + way(' class="walk"'),
      "<style>.walk{stroke-dasharray:100;animation:walk 5s ease-in-out infinite}@keyframes walk{0%{stroke-dashoffset:100}80%,100%{stroke-dashoffset:0}}</style>",
    );
  }
  return files;
}
