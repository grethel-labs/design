// The same with OpsTend; scripts/record-opstend.mjs says where `@opstend` is.
import { addForm, onLeave } from "@opstend/elements/leave";
import { Page, usePage } from "@opstend/elements/Page";
import { useElement } from "@opstend/elements/useElement";
import { act, pageContext } from "@opstend/elements/zorec";
import { playActions } from "./actions.tsx";

const kit = {
  Page,
  useElement,
  usePage,
  act: (page, wanted) => act(page, wanted, () => undefined),
  data: (page, share) => {
    const [path, query] = location.hash.slice(1).split("?");
    return pageContext(page, path, new URLSearchParams(query), share);
  },
  forms: () => ({ add: addForm, asks: onLeave }),
  notAllowed: "Zorec prepares changes only in “Change” mode.",
};
Object.assign(window, { played: playActions(kit) });
