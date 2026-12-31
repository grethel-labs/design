/** @jsxImportSource react */
import "@grethel-labs/design/elements.css";
import { act, pageData } from "@grethel-labs/design/assistant";
import { Page, useElement, usePage, type PageView } from "@grethel-labs/design/elements";
import {
  playActions,
  UNSEAL,
  UNSEAL_SAYS,
  UPDATES,
  UPDATES_SAYS,
  type ActionKit,
} from "./actions.tsx";

const rules = {
  person: [{ calls: new RegExp(`^${UNSEAL}$`), reason: UNSEAL_SAYS }],
  asks: { [UPDATES]: UPDATES_SAYS },
};
const kit: ActionKit = {
  Page: ({ children }) => <Page rules={rules}>{children}</Page>,
  useElement,
  usePage,
  act: (page, wanted) => act(page, wanted, { name: "Zorec", own: "zorec" }),
  data: (page, shareTyped) => pageData(page, { shareTyped, own: "zorec" }),
  forms: (page: PageView) => ({
    add: (form) => page.forms.add(form),
    asks: (asker) => page.forms.asks(asker),
  }),
  notAllowed: "Zorec prepares changes only when you allow it.",
};
Object.assign(window, { played: playActions(kit) });
