// The names every theme fills in. A name here is public: consumers use it as `--gl-<name>`.

/** Colours. Each has a light and a dark value. */
export const COLOURS = [
  "bg",
  "card",
  "note",
  "shade",
  "fg",
  "muted",
  "line",
  "line2",
  "focus",
  "accent",
  "on-accent",
  "soft",
  "ok",
  "ok-soft",
  "warn",
  "warn-soft",
  "bad",
  "bad-soft",
  "info",
  "info-soft",
  "idle",
  "idle-soft",
] as const;

/** Everything else. One value for light and dark. */
export const VALUES = [
  "font-read",
  "font-head",
  "font-action",
  "font-mono",
  "weight-head",
  "weight-action",
  "radius-card",
  "radius-control",
  "radius-dialog",
  "border",
  "t-fast",
  "t-mid",
  "t-slow",
  "ease-out",
  "ease-in",
  "ease-pop",
  "typing",
] as const;

export type Colour = (typeof COLOURS)[number];
export type Value = (typeof VALUES)[number];

/** Pairs that appear on each other, with the contrast WCAG 2.2 AA asks for. */
export const PAIRS: readonly { front: Colour; back: Colour; least: number }[] = [
  ...(["bg", "card", "note", "soft"] as const).map((back) => ({
    front: "fg" as const,
    back,
    least: 4.5,
  })),
  ...(["muted", "accent", "ok", "warn", "bad", "info", "idle"] as const).flatMap((front) =>
    (["bg", "card"] as const).map((back) => ({ front, back, least: 4.5 })),
  ),
  ...(["ok", "warn", "bad", "info", "idle"] as const).map((front) => ({
    front,
    back: `${front}-soft` as const,
    least: 4.5,
  })),
  { front: "muted", back: "note", least: 4.5 },
  { front: "muted", back: "soft", least: 4.5 },
  { front: "on-accent", back: "accent", least: 4.5 },
  { front: "accent", back: "soft", least: 3 },
  ...(["line2", "focus"] as const).flatMap((front) =>
    (["bg", "card"] as const).map((back) => ({ front, back, least: 3 })),
  ),
];

/** States a person has to tell apart at a glance, and how far apart they have to look (OKLab). A sign and a
 * word always stand beside them. */
export const STATES = ["ok", "warn", "bad"] as const satisfies readonly Colour[];
export const ALIKE = 0.08;
