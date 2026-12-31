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
interface Offered {
  actions?: { choices?: { value: string }[] }[];
}
/** Ours tells a choice as its value and its name, OpsTend only the value. */
const onlyValues = (entry: Offered) =>
  entry.actions
    ? {
        ...entry,
        actions: entry.actions.map(({ choices, ...action }) => ({
          ...action,
          ...(choices && { choices: choices.map(({ value }) => value) }),
        })),
      }
    : entry;
const kit: ActionKit = {
  Page: ({ children }) => <Page rules={rules}>{children}</Page>,
  useElement,
  usePage,
  act: (page, wanted) => act(page, wanted, { name: "Zorec", own: "zorec" }),
  data: (page, shareTyped) => {
    const data = pageData(page, { shareTyped, own: "zorec" });
    return { ...data, index: data.index.map(onlyValues) };
  },
  forms: (page: PageView) => ({
    add: (form) => page.forms.add(form),
    asks: (asker) => page.forms.asks(asker),
  }),
  notAllowed: "Zorec prepares changes only when you allow it.",
};
Object.assign(window, { played: playActions(kit) });
