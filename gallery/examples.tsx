/** @jsxImportSource react */
// Every element in every state. The gallery shows them; test/unit/html.test.ts compares them with
// the HTML in docs/html.md.
import type { ReactElement } from "react";
import { Button } from "@grethel-labs/design/elements";

export const EXAMPLES: Record<string, ReactElement> = {
  "button/plain": <Button>Open</Button>,
  "button/primary": <Button look="primary">Save</Button>,
  "button/danger": <Button look="danger">Remove</Button>,
  "button/quiet": <Button look="quiet">Cancel</Button>,
  "button/pressed": <Button pressed>Day</Button>,
  "button/busy": <Button busy>Saving</Button>,
  "button/off": <Button disabled="Enter a name first.">Save</Button>,
  "button/submit": (
    <Button submit look="primary">
      Send
    </Button>
  ),
  "button/long": (
    <Button>
      Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenaufbewahrungsschrank wieder öffnen
    </Button>
  ),
};
