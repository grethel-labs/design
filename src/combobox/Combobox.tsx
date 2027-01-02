// One of many, found by typing: a server, a guest. It says about itself what `Choice` says. An entry of its
// own, because Base UI comes with it.
import { useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { Asked } from "../elements/controls/asked.tsx";
import { useOneOf, type OneOfProps } from "../elements/controls/choose.ts";
import { areaOf } from "../elements/controls/hint.ts";
import type { Option } from "../elements/controls/native.tsx";
import { Frame } from "../elements/Frame.tsx";
import { Icon } from "../elements/parts/Icon.tsx";
import { useSay } from "../elements/parts/named.tsx";
import {
  Combobox as Root,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../shadcn/combobox.tsx";

export type ComboboxProps = OneOfProps & {
  /** Stands in the field while nothing is chosen. */
  placeholder?: string;
};

const never = () => () => undefined;
/** Whether a script runs already: not on a server, nor while its page is taken over. */
const useHere = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

export function Combobox(props: ComboboxProps) {
  const el = useOneOf(props);
  const { id: _, name, options, value, onChange, effect: _effect, ask: _ask, ...more } = props;
  const { field, placeholder, ...asked } = more;
  const { problem, disabled } = asked;
  const here = useHere();
  const chosen = options.find((option) => option.value === value);
  return (
    <Asked {...asked} name={name}>
      {({ id, describedBy }) => {
        const input = {
          id,
          className: "gl-input",
          placeholder,
          "aria-invalid": problem ? true : undefined,
          "aria-describedby": describedBy,
        };
        const off = Boolean(disabled);
        return (
          <span {...el} className="gl-box gl-combobox">
            <Frame shape="box" />
            {here ? (
              <Search {...{ name, options, chosen, onChange, off, input }} />
            ) : (
              // From a server comes only its look. Base UI would write a `style` into the HTML, which a
              // strict Content Security Policy refuses.
              <input {...input} value={chosen?.name ?? ""} readOnly disabled={off} />
            )}
            {field && <input type="hidden" name={field} value={value} disabled={off} />}
          </span>
        );
      }}
    </Asked>
  );
}

interface SearchProps {
  name: string;
  options: readonly Option[];
  chosen?: Option;
  onChange: (value: string) => void;
  off: boolean;
  input: ComponentProps<"input"> & { className: string };
}

function Search({ name, options, chosen, onChange, off, input }: SearchProps) {
  const say = useSay();
  const box = useRef<HTMLSpanElement>(null);
  const [open, show] = useState(false);
  return (
    <Root
      items={options}
      open={open}
      onOpenChange={show}
      value={chosen ?? null}
      onValueChange={(option: Option | null, event) => {
        // Emptying the field is how a search begins; it does not take the choice away.
        if (!option || option.disabled) event.cancel();
        else onChange(option.value);
      }}
      itemToStringLabel={(option: Option) => option.name}
      itemToStringValue={(option: Option) => option.value}
      isItemEqualToValue={(one: Option, other: Option) => one.value === other.value}
      onInputValueChange={(_text, event) => {
        if (event.reason === "escape-key") event.cancel();
      }}
      disabled={off}
      autoHighlight
    >
      <span ref={box} className="gl-combobox-place">
        <ComboboxInput
          {...input}
          // Base UI leaves the list open when there is nothing to reach before the field.
          onKeyDown={(event) => {
            if (event.key === "Tab") show(false);
          }}
        />
        <ComboboxTrigger aria-label={say("Show all")}>
          <Icon name="chevron-down" size={18} />
        </ComboboxTrigger>
      </span>
      <ComboboxContent
        anchor={box}
        container={{
          get current() {
            return areaOf(box.current);
          },
        }}
      >
        <Frame shape="box" />
        <ComboboxEmpty>{say("Nothing is called that.")}</ComboboxEmpty>
        <ComboboxList aria-label={name}>
          {(option: Option) => (
            <ComboboxItem
              key={option.value}
              value={option}
              disabled={Boolean(option.disabled)}
              indicator={<Icon name="check" size={18} />}
            >
              <span className="gl-option-words">
                <span>{option.name}</span>
                {option.help && <span className="gl-sub">{option.help}</span>}
                {option.disabled && <span className="gl-sub">{option.disabled}</span>}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Root>
  );
}
