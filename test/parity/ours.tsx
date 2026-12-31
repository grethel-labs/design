import "@grethel-labs/design/elements.css";
import { Inside, Page, useElement, useHold, usePage } from "@grethel-labs/design/elements";
import { play, type Kit } from "./scenario.tsx";

const kit: Kit = {
  Page,
  Inside,
  useElement,
  usePage,
  useHold,
  assistant: "assistant",
  classes: { mark: "gl-mark", voice: "gl-unseen" },
};
Object.assign(window, { played: play(kit) });
