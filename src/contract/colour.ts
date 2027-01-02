// Arithmetic with colours written as #rrggbb. Changes happen in OKLCH, where the same step looks the same
// for every hue (https://bottosson.github.io/posts/oklab).
import { HEX } from "./patterns.ts";

/** Lightness 0 to 1, colourfulness from 0 on, hue in radians. */
export type Lch = readonly [light: number, chroma: number, hue: number];
type Three = readonly [number, number, number];

const IS_HEX = new RegExp(HEX);
/** Whether this is a colour that may go into a style sheet: `#rrggbb` and nothing else. */
export const isColour = (value: unknown): value is string =>
  typeof value === "string" && IS_HEX.test(value);

const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16) / 255;
const channels = (hex: string): Three => [channel(hex, 1), channel(hex, 3), channel(hex, 5)];
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const within = (c: number) => Math.min(1, Math.max(0, c));
const toHex = (given: Three) =>
  `#${given
    .map((c) =>
      Math.round(within(c) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(toLinear) as unknown as Three;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast of two `#rrggbb` colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function toLab(hex: string): Three {
  const [r, g, b] = channels(hex).map(toLinear) as unknown as Three;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function toLch(hex: string): Lch {
  const [light, a, b] = toLab(hex);
  return [light, Math.hypot(a, b), Math.atan2(b, a)];
}

function linearOf([light, chroma, hue]: Lch): Three {
  const [a, b] = [chroma * Math.cos(hue), chroma * Math.sin(hue)];
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** The colour, paler where a screen cannot show it as colourful as asked. */
export function fromLch([light, chroma, hue]: Lch): string {
  let c = chroma;
  let found = linearOf([light, c, hue]);
  while (c > 0.0005 && found.some((part) => part < -0.0005 || part > 1.0005)) {
    c *= 0.93;
    found = linearOf([light, c, hue]);
  }
  return toHex(found.map((part) => fromLinear(within(part))) as unknown as Three);
}

/** `part` of the way from one colour to the other, as the browser mixes what is see-through. */
export function mix(from: string, to: string, part: number): string {
  const [a, b] = [channels(from), channels(to)];
  return toHex(a.map((c, i) => c * (1 - part) + b[i]! * part) as unknown as Three);
}

/** How far apart two colours look: 0 is the same, black and white are 1 apart. */
export function distance(a: string, b: string): number {
  const [x, y] = [toLab(a), toLab(b)];
  return Math.hypot(...x.map((part, i) => part - y[i]!));
}
