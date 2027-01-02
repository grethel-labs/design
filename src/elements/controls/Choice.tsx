// One of several: a menu, chips beside each other, or a list with a sentence for each. A long one with a
// search is `Combobox`, in an entry of its own.
import { Frame } from "../Frame.tsx";
import { Asked } from "./asked.tsx";
import { useOneOf, type OneOfProps } from "./choose.ts";
import { SelectBox, type Option } from "./native.tsx";
import { offBecause } from "./why.ts";

export type ChoiceProps = OneOfProps & {
  look?: "menu" | "chips" | "list";
  /** What is chosen is a secret: only a person chooses it, and it is not in the index. Say so from the
   * start. */
  secret?: boolean;
};

export function Choice({ look = "menu", ...props }: ChoiceProps) {
  const el = useOneOf(props);
  const {
    id: _,
    name,
    options,
    value,
    onChange,
    effect: _effect,
    ask: _ask,
    secret: _secret,
    field,
    ...asked
  } = props;
  const { problem, disabled } = asked;
  const off = Boolean(disabled);
  return (
    <Asked {...asked} name={name} group={look !== "menu"}>
      {({ id: own, label, describedBy }) => {
        const group = { ...el, "aria-labelledby": label, "aria-describedby": describedBy };
        const several = { options, value, onChange, off };
        if (look === "chips")
          return (
            <div {...group} className="gl-chips" role="group">
              <Chips {...several} />
            </div>
          );
        if (look === "list")
          return (
            <div {...group} className="gl-choices" role="radiogroup">
              <Radios {...several} name={field ?? own} />
            </div>
          );
        return (
          <SelectBox
            el={el}
            id={own}
            name={field}
            value={value}
            options={options}
            onText={onChange}
            disabled={off}
            aria-invalid={problem ? true : undefined}
            aria-describedby={describedBy}
          />
        );
      }}
    </Asked>
  );
}

interface Several {
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  off: boolean;
}

export const Chips = ({ options, value: now, onChange, off }: Several) =>
  options.map(({ value, name, disabled }) => (
    <button
      key={value}
      type="button"
      className="gl-chip"
      aria-pressed={value === now}
      disabled={off}
      onClick={() => onChange(value)}
      {...(disabled && !off && offBecause(disabled))}
    >
      <Frame shape={value === now ? "chosen" : "pill"} seed={value} />
      {name}
    </button>
  ));

export const Radios = ({
  options,
  value: now,
  onChange,
  off,
  name: field,
}: Several & { name: string }) =>
  options.map(({ value, name, help, disabled }) => (
    <label key={value} className="gl-choice">
      <Frame shape="box" seed={value} />
      <input
        type="radio"
        name={field}
        value={value}
        checked={value === now}
        disabled={off || Boolean(disabled)}
        onChange={() => onChange(value)}
      />
      <span className="gl-choice-words">
        <span className="gl-choice-name">{name}</span>
        {help && <span className="gl-sub">{help}</span>}
        {disabled && <span className="gl-sub">{disabled}</span>}
      </span>
    </label>
  ));
