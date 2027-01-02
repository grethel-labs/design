// What a switched-off control answers: nothing happens, and the reason stands beside it. A control that
// says why stays within reach of keyboard, finger and screen reader (`aria-disabled`); this is the one
// place that keeps it from doing anything.
import type { FocusEvent, MouseEvent } from "react";
import { hint } from "./hint.ts";

const tell = (control: HTMLElement, why: string, aloud: boolean) =>
  hint(control, why, {
    aloud,
    // A moment, and time to read each letter.
    stands: 4000 + 60 * why.length,
    holds: () => control.ariaDisabled === "true" && control.title === why,
  });

/** The props of a control that is off. A finger, Enter in a form, the space bar and a script all come
 * through the click, and no form is sent, no box ticked, nothing around it pressed. */
export const offBecause = (why: string) => ({
  title: why,
  "aria-disabled": true,
  onClick: (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    tell(event.currentTarget, why, true);
  },
  // Reached with the keyboard. A screen reader has it from the title already.
  onFocus: ({ currentTarget }: FocusEvent<HTMLElement>) => {
    if (currentTarget.matches(":focus-visible")) tell(currentTarget, why, false);
  },
});
