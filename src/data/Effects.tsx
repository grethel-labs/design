// What else a step touches, before someone agrees to it. The worst comes first, whatever the order it is
// given in; what gets lost is never folded away, and there is always a word on the way back.
import { useState } from "react";
import type { ElementState } from "../elements/contract/types.ts";
import { useElement } from "../elements/contract/useElement.ts";
import { Button } from "../elements/controls/Button.tsx";
import { Within, type Data, type Named } from "../elements/parts/named.tsx";
import { State, type Tone } from "../elements/parts/State.tsx";
import { useNumbers, useTell } from "./words.ts";

export type EffectKind = "gone" | "unknown" | "stops" | "changes" | "new" | "stays";

export interface EffectItem {
  /** `stops`: it cannot be reached for a while. */
  kind: EffectKind;
  name: string;
  note?: string;
  /** How long: "about 3 min". */
  time?: string;
}

export type EffectsProps = Named &
  Data & {
    name: string;
    items: readonly EffectItem[];
    /** How to get back to how it was. `false`: there is no way back. Left out it says that nobody knows. */
    back?: string | false;
    /** The language of numbers, "de"; the browser's unless given. */
    lang?: string;
  };

interface Told {
  tone: Tone;
  title: string;
  one: string;
  more: string;
  /** Always shown in full. */
  open?: boolean;
}

const KINDS: Record<EffectKind, Told> = {
  gone: {
    tone: "bad",
    title: "Gets lost",
    one: "1 gets lost",
    more: "{count} get lost",
    open: true,
  },
  unknown: {
    tone: "warn",
    title: "Nobody knows what happens to it",
    one: "1 with unknown effect",
    more: "{count} with unknown effect",
    open: true,
  },
  stops: {
    tone: "warn",
    title: "Cannot be reached for a while",
    one: "1 cannot be reached for a while",
    more: "{count} cannot be reached for a while",
  },
  changes: { tone: "info", title: "Changes", one: "1 changes", more: "{count} change" },
  new: { tone: "info", title: "Is added", one: "1 is added", more: "{count} are added" },
  stays: {
    tone: "ok",
    title: "Stays as it is",
    one: "1 stays as it is",
    more: "{count} stay as they are",
  },
};
const ORDER = Object.keys(KINDS) as EffectKind[];
/** So many of a kind are shown; one more is not worth a button. */
const FIRST = 4;

export function Effects({ id, name, items, back, lang, ...data }: EffectsProps) {
  const tell = useTell();
  const { bare } = useNumbers({ lang });
  // A kind that nobody has heard of is told as that, and never left out.
  const kindOf = ({ kind }: EffectItem) => (Object.hasOwn(KINDS, kind) ? kind : "unknown");
  const groups = ORDER.map((kind) => ({
    kind,
    of: items.filter((item) => kindOf(item) === kind),
  })).filter(({ of }) => of.length > 0);
  const sum = groups
    .map(({ kind, of }) =>
      of.length === 1 ? tell(KINDS[kind].one) : tell(KINDS[kind].more, { count: bare(of.length) }),
    )
    .join(", ");
  const way =
    back === false
      ? tell("It cannot be undone.")
      : back || tell("Nobody knows whether it can be undone.");
  const nothing = tell("Nothing else is touched by it.");
  const told = items.length > 0 || back !== undefined;
  const value = [
    ...(groups.length > 0 ? [] : [nothing]),
    ...groups.map(
      ({ kind, of }) => `${tell(KINDS[kind].title)}: ${of.map((item) => item.name).join(", ")}`,
    ),
    ...(told ? [`${tell("Way back:")} ${way}`] : []),
  ].join("\n");
  const worst = groups[0] && KINDS[groups[0].kind].tone;
  const state: ElementState | undefined =
    worst === "bad" ? "problem" : worst === "warn" ? "warning" : undefined;
  const el = useElement(id ? { id, kind: "text", name, value, state } : null);
  return (
    <div {...data} {...el} className="gl-effects" role="group" aria-label={name}>
      <b>{name}</b>
      <p>{sum ? `${sum}.` : nothing}</p>
      <Within of={id}>
        {groups.map(({ kind, of }) => (
          <Group key={kind} kind={kind} of={of} parent={id} count={bare} />
        ))}
      </Within>
      {told && (
        <p className="gl-effects-back">
          <b>{tell("Way back:")}</b> {way}
        </p>
      )}
    </div>
  );
}

interface GroupProps {
  kind: EffectKind;
  of: readonly EffectItem[];
  parent?: string | null;
  count: (value: number) => string;
}

function Group({ kind, of, parent, count }: GroupProps) {
  const tell = useTell();
  const [all, setAll] = useState(false);
  const { tone, title, open } = KINDS[kind];
  const folds = !open && of.length > FIRST + 1;
  const words = all
    ? tell("Show fewer")
    : tell("Show {count} more", { count: count(of.length - FIRST) });
  const press = { effect: "look", onPress: () => setAll(!all) } as const;
  return (
    <div className={`gl-effects-group gl-effects-${kind}`}>
      <State tone={tone}>{tell(title)}</State>
      <ul>
        {(folds && !all ? of.slice(0, FIRST) : of).map(({ name, note, time }, i) => (
          <li key={i}>
            <span>
              <b>{name}</b> {note && <span className="gl-data-quiet">{note}</span>}
            </span>
            {time && <span>{time}</span>}
          </li>
        ))}
      </ul>
      {folds && (
        <Button
          small
          look="quiet"
          aria-expanded={all}
          {...(parent ? { id: `${parent}/more-${kind}`, name: words } : { name: words })}
          {...press}
        >
          {words}
        </Button>
      )}
    </div>
  );
}
