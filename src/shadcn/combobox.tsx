// From shadcn/ui, `combobox` in the style `base-nova`, as of 2027-01-02 (MIT, see THIRD_PARTY_NOTICES.md).
// `npm run shadcn` shows what has changed there since, and takes nothing over.
//
// Changed here:
// - Only the parts in use. Left out: value, clear, groups, labels, collection, separator and chips.
// - The input stands in the box of our fields, not in shadcn's InputGroup.
// - Classes have the prefix `gl:`; scripts/tailwind.mjs writes their CSS when the package is built, so
//   nobody needs Tailwind. `gl-popup` and `gl-option` are for themes.
// - Rows are 44 px high and the text has 16 px. Rows that are off can be read: no opacity.
// - Movement is left to our style sheets. The popup opens in the theme area of its field.
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import type { ReactNode } from "react";

const cn = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");
/** `className` of Base UI can be a function; here it is always words. */
type Plain<T> = Omit<T, "className"> & { className?: string };

const Combobox = ComboboxPrimitive.Root;
const ComboboxInput = ComboboxPrimitive.Input;

function ComboboxTrigger({
  className,
  children,
  ...props
}: Plain<ComboboxPrimitive.Trigger.Props>) {
  return (
    <ComboboxPrimitive.Trigger
      data-slot="combobox-trigger"
      className={cn(
        "gl:absolute gl:inset-y-0 gl:end-0 gl:flex gl:w-11 gl:cursor-pointer gl:items-center gl:justify-center gl:bg-transparent gl:p-0 gl:text-muted-foreground gl:disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    >
      {children}
    </ComboboxPrimitive.Trigger>
  );
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  container,
  ...props
}: Plain<ComboboxPrimitive.Popup.Props> &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "anchor"
  > &
  Pick<ComboboxPrimitive.Portal.Props, "container">) {
  return (
    <ComboboxPrimitive.Portal container={container}>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        positionMethod="fixed"
        className="gl:isolate gl:z-95"
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          className={cn(
            "gl-popup gl:group/combobox-content gl:relative gl:max-h-(--available-height) gl:w-(--anchor-width) gl:max-w-(--available-width) gl:bg-popover gl:text-popover-foreground",
            className,
          )}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

function ComboboxList({ className, ...props }: Plain<ComboboxPrimitive.List.Props>) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "gl:relative gl:max-h-[min(20rem,calc(var(--available-height)-1rem))] gl:scroll-py-1 gl:overflow-y-auto gl:overscroll-contain gl:p-1 gl:data-empty:p-0",
        className,
      )}
      {...props}
    />
  );
}

function ComboboxItem({
  className,
  children,
  indicator,
  ...props
}: Plain<ComboboxPrimitive.Item.Props> & { indicator: ReactNode }) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "gl-option gl:relative gl:box-border gl:flex gl:min-h-11 gl:w-full gl:cursor-default gl:items-center gl:gap-2 gl:py-2 gl:ps-3 gl:pe-10 gl:text-[1rem] gl:select-none gl:data-disabled:text-muted-foreground gl:data-highlighted:bg-accent",
        className,
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ItemIndicator
        render={
          <span className="gl:pointer-events-none gl:absolute gl:end-3 gl:flex gl:items-center gl:justify-center" />
        }
      >
        {indicator}
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
}

/** Base UI keeps the node and reads it out when its words come, so the space is around the words. */
function ComboboxEmpty({ className, children, ...props }: Plain<ComboboxPrimitive.Empty.Props>) {
  return (
    <ComboboxPrimitive.Empty data-slot="combobox-empty" {...props}>
      <div
        className={cn("gl:p-3 gl:text-center gl:text-[1rem] gl:text-muted-foreground", className)}
      >
        {children}
      </div>
    </ComboboxPrimitive.Empty>
  );
}

export {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
};
