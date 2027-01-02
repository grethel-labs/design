// Which pattern lies behind something, how dense and how strong, and another one of its kind. The app keeps
// the value and hands it to <Ground>.
import type { Pattern } from "../../contract/pattern.ts";
import { useSay, type Named } from "../parts/named.tsx";
import { Button } from "./Button.tsx";
import { Choice } from "./Choice.tsx";
import { Slider } from "./Slider.tsx";

export interface PatternValue {
  /** The `name` of a pattern, or "" for none. */
  pattern: string;
  seed: number;
  /** From 1 to 5. */
  density: number;
  /** From 0 to 100. */
  strength: number;
}

export type PatternPickProps = Named & {
  name: string;
  patterns: readonly Pattern[];
  value: PatternValue;
  onChange: (value: PatternValue) => void;
  /** Why it cannot be used, as a sentence. */
  disabled?: string | false;
};

const anySeed = () => Math.floor(Math.random() * 100_000);

export function PatternPick({ id, name, patterns, value, onChange, disabled }: PatternPickProps) {
  const say = useSay();
  const part = (of: string) => (id ? `${id}/${of}` : undefined) as string;
  const off = disabled || (!value.pattern && say("Choose a pattern first."));
  const to = (next: Partial<PatternValue>) => onChange({ ...value, ...next });
  return (
    <div className="gl-pattern" role="group" aria-label={name}>
      <Choice
        id={part("pattern")}
        look="chips"
        name={name}
        options={[
          ...patterns.map((one) => ({ value: one.name, name: say(one.title) })),
          { value: "", name: say("None") },
        ]}
        value={value.pattern}
        onChange={(pattern) => to({ pattern })}
        disabled={disabled}
      />
      <Slider
        id={part("density")}
        name={say("Density")}
        min={1}
        max={5}
        value={value.density}
        onChange={(density) => to({ density })}
        disabled={off}
      />
      <Slider
        id={part("strength")}
        name={say("Strength")}
        value={value.strength}
        onChange={(strength) => to({ strength })}
        disabled={off}
      />
      <Button
        id={part("another")}
        name={say("Another one")}
        effect="draft"
        icon="refresh"
        onPress={() => to({ seed: anySeed() })}
        disabled={off}
      />
    </div>
  );
}
