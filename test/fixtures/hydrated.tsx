/** @jsxImportSource react */
// A page that came from a server and is taken over, for combobox.test.ts.
import "@grethel-labs/design/elements.css";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";
import { Combobox } from "@grethel-labs/design/combobox";
import { Page } from "@grethel-labs/design/elements";

const SERVERS = ["attic", "garden"].map((value) => ({ value, name: `The ${value}` }));
const app = (
  <Page exposed name="App">
    <Combobox
      id="server"
      field="server"
      name="Server"
      options={SERVERS}
      value="garden"
      onChange={() => undefined}
    />
  </Page>
);
const box = document.createElement("div");
box.dataset.glTheme = "plain";
box.innerHTML = renderToString(app);
document.body.append(box);
hydrateRoot(box, app, {
  onRecoverableError: (error) => console.error("not the same as from the server", error),
});
