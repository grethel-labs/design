// The same with the elements of OpsTend; scripts/record-opstend.mjs says where `@opstend` is.
import { Inside, Page, useHold, usePage } from "@opstend/elements/Page";
import { useElement } from "@opstend/elements/useElement";
import { play } from "./scenario.tsx";

const kit = {
  Page,
  Inside,
  useElement,
  usePage,
  useHold,
  assistant: "zorec",
  classes: { mark: "mark-under", voice: "mark-words" },
};
Object.assign(window, { played: play(kit) });
