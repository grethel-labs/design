// One of many, found by typing: a server, a guest. It says about itself what `Choice` says. An entry of its
// own, because Base UI comes with it.
import { useRef } from "react";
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

export function Combobox(props: ComboboxProps) {
  const el = useOneOf(props);
  const { id: _, name, options, value, onChange, effect: _effect, ask: _ask, ...more } = props;
  const { field, placeholder, ...asked } = more;
  const { problem, disabled } = asked;
  const say = useSay();
  const box = useRef<HTMLSpanElement>(null);
  return (
    <Asked {...asked} name={name}>
      {({ id, describedBy }) => (
        <Root
          items={options}
          value={options.find((option) => option.value === value) ?? null}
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
          name={field}
          disabled={Boolean(disabled)}
          autoHighlight
        >
          <span {...el} className="gl-box gl-combobox">
            <Frame shape="box" />
            <span ref={box} className="gl-combobox-place">
              <ComboboxInput
                id={id}
                className="gl-input"
                placeholder={placeholder}
                aria-invalid={problem ? true : undefined}
                aria-describedby={describedBy}
              />
              <ComboboxTrigger aria-label={say("Show all")}>
                <Icon name="chevron-down" size={18} />
              </ComboboxTrigger>
            </span>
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
      )}
    </Asked>
  );
}
