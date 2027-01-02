// A colour for an app, an area or an element: some to begin with, every other one, and how it looks in
// light and dark. The app keeps what was chosen.
import { useContext, useMemo } from "react";
import { contrast, isColour } from "../../contract/colour.ts";
import { palette, type Moved } from "../../contract/palette.ts";
import { Area } from "../area.ts";
import type { ActionResult, ControlSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Design } from "../Design.tsx";
import { useSay, type Named } from "../parts/named.tsx";
import { Asked, type AskedProps } from "./asked.tsx";
import { Button } from "./Button.tsx";
import { Chips } from "./Choice.tsx";
import { useFormMarks } from "./formMarks.ts";
import { namedBy } from "./hint.ts";

export interface Swatch {
  /** `#rrggbb` */
  value: string;
  name: string;
}

export type ColourPickProps = Named &
  AskedProps & {
    name: string;
    /** `#rrggbb`, or "" for the colour of the theme. */
    value: string;
    onChange: (value: string) => void;
    /** Colours to begin with. */
    swatches?: readonly Swatch[];
    /** The `name` of the native field in its form. */
    field?: string;
  };

const SWATCHES: readonly Swatch[] = [
  { value: "#0b7168", name: "Teal" },
  { value: "#2456a6", name: "Blue" },
  { value: "#6a3fc4", name: "Violet" },
  { value: "#b3245f", name: "Berry" },
  { value: "#c62828", name: "Red" },
  { value: "#c77700", name: "Amber" },
  { value: "#3f7d20", name: "Moss" },
  { value: "#5a6470", name: "Grey" },
];

const MOVED = {
  light: {
    darker: "A little darker in the light view, so that it can be read.",
    lighter: "A little lighter in the light view, so that it can be read.",
  },
  dark: {
    darker: "A little darker in the dark view, so that it can be read.",
    lighter: "A little lighter in the dark view, so that it can be read.",
  },
};
const sentence = ({ scheme, why }: Moved) =>
  why === "darker" || why === "lighter" ? MOVED[scheme][why] : "";

export function ColourPick(props: ColourPickProps) {
  const { id, name, value, onChange, swatches, field, ...asked } = props;
  const { edited, missing, problem, disabled } = asked;
  const say = useSay();
  const area = useContext(Area);
  const now = isColour(value) ? value.toLowerCase() : "";
  const own = area?.theme.colours;
  const shown = useMemo(() => (own ? palette(own, now || {}) : null), [own, now]);
  const set = async (input?: unknown): Promise<ActionResult> => {
    if (input !== "" && !isColour(input))
      return { ok: false, reason: say("Give a colour as #rrggbb.") };
    onChange(input.toLowerCase());
    return { ok: true };
  };
  const spec: ControlSpec | null = id
    ? {
        id,
        name,
        kind: "field",
        state: disabled ? "off" : now ? undefined : "empty",
        disabled: disabled || undefined,
        value: now,
        share: "value",
        actions: [{ name: "set", effect: "draft", input: { type: "string" }, run: set }],
      }
    : null;
  const el = useElement(spec);
  useFormMarks(id, { edited, missing, problem });
  const off = Boolean(disabled);
  const offered = swatches ?? SWATCHES.map((one) => ({ ...one, name: say(one.name) }));
  const moved = shown?.moved ?? [];
  return (
    <Asked {...asked} name={name} group>
      {({ label, describedBy }) => (
        <div
          {...el}
          className="gl-colours"
          role="group"
          aria-labelledby={label}
          aria-describedby={describedBy}
        >
          <div className="gl-chips">
            <Chips
              options={[{ value: "", name: say("As the theme") }]}
              value={now}
              onChange={onChange}
              off={off}
            />
            {offered
              .filter((one) => isColour(one.value))
              .map((one) => (
                <button
                  key={one.value}
                  type="button"
                  className="gl-swatch"
                  aria-label={one.name}
                  aria-pressed={one.value.toLowerCase() === now}
                  disabled={off}
                  onClick={() => onChange(one.value.toLowerCase())}
                  {...namedBy(one.name)}
                >
                  <Dot colour={one.value} tick={one.value.toLowerCase() === now} />
                </button>
              ))}
            <input
              type="color"
              className="gl-swatch-any"
              name={field}
              aria-label={say("Another colour")}
              value={now || own?.accent.light || "#808080"}
              disabled={off}
              onChange={(event) => onChange(event.target.value.toLowerCase())}
            />
          </div>
          <span className="gl-help" role="status">
            {[now || say("As the theme"), ...moved.map((one) => say(sentence(one)))]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {area && shown && (
            <div className="gl-colours-views" aria-hidden="true" inert>
              {(["light", "dark"] as const).map((scheme) => (
                <Design key={scheme} theme={area.theme} scheme={scheme} colours={now || null}>
                  <div className="gl-colours-view">
                    <span className="gl-colours-tones">
                      {say(scheme === "light" ? "Light view" : "Dark view")}
                      {moved
                        .filter((one) => one.scheme === scheme)
                        .map(({ from, to }) => (
                          <span key={to} className="gl-colours-tones">
                            <Dot colour={from} />
                            <bdi>→</bdi>
                            <Dot colour={to} />
                          </span>
                        ))}
                    </span>
                    <Button look="primary">{say("Save")}</Button>
                    <Button pressed>{say("Chosen")}</Button>
                    <span className="gl-link">{say("Link")}</span>
                  </div>
                </Design>
              ))}
            </div>
          )}
        </div>
      )}
    </Asked>
  );
}

/** A drawn circle and not a background: a page from a server may carry no `style` attributes, and forced
 * colours would take a background away. */
const Dot = ({ colour, tick }: { colour: string; tick?: boolean }) => (
  <svg className="gl-dot" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill={colour} />
    {tick && (
      <path
        d="M7 12.5l3.5 3.5L17 8.5"
        stroke={contrast(colour, "#ffffff") >= 4.5 ? "#ffffff" : "#000000"}
      />
    )}
  </svg>
);
