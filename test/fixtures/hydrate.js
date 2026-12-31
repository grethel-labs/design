// The server's HTML is on the page and already drawn when React takes it over.
import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Button, Design, Page } from "@grethel-labs/design/elements";
import { paint } from "@grethel-labs/design/paint";
import { sketch } from "@grethel-labs/design/themes/sketch";

const press = { id: "a", name: "Open", effect: "look", onPress: () => undefined };
const area = createElement(Design, { theme: sketch }, createElement(Button, press));
const app = createElement(Page, null, area);
const host = document.createElement("div");
host.innerHTML = renderToString(app);
document.body.append(host);
paint(sketch);
const wait = setInterval(() => {
  if (!host.querySelector(".gl-ink")) return;
  clearInterval(wait);
  const before = host.querySelector("svg");
  hydrateRoot(host, app, { onRecoverableError: (error) => console.error(error) });
  setTimeout(() => {
    document.body.dataset.same = String(before === host.querySelector("svg"));
  }, 200);
}, 10);
