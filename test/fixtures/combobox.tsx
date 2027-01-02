/** @jsxImportSource react */
// An app for combobox.test.ts: a long choice on the page, in a form and in a dialog.
import "@grethel-labs/design/elements.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { act, pageData } from "@grethel-labs/design/assistant";
import { Combobox } from "@grethel-labs/design/combobox";
import { Button, Dialog, Page } from "@grethel-labs/design/elements";

const SERVERS = Array.from({ length: 300 }, (_, i) => ({
  value: `s${i}`,
  name: `Server ${i}`,
  help: i === 7 ? "Keeps the photos" : undefined,
  disabled: i === 2 && "It is off.",
}));
Object.assign(window, { act, pageData, sent: null });

function App() {
  const [server, choose] = useState("s1");
  const [open, show] = useState(false);
  const props = { name: "Server", options: SERVERS, value: server, onChange: choose };
  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          Object.assign(window, { sent: new FormData(event.currentTarget).get("server") });
        }}
      >
        <Combobox {...props} id="server" field="server" help="Where it runs." />
        <Button submit>Send</Button>
      </form>
      <Combobox
        id="none"
        name="Backup server"
        options={SERVERS}
        value=""
        onChange={() => undefined}
        placeholder="Choose one"
        missing="Choose one of them."
      />
      <Combobox {...props} id="fixed" name="Fixed" disabled="It is set once." />
      <Button id="open" name="Open" effect="look" onPress={() => show(true)} />
      <Dialog id="sheet" name="Sheet" open={open} onClose={() => show(false)}>
        <Combobox {...props} id="sheet/server" name="Move to" />
      </Dialog>
    </>
  );
}

document.title = "Servers";
const box = document.createElement("div");
box.dataset.glTheme = "plain";
document.body.append(box);
createRoot(box).render(
  <Page exposed name="App">
    <App />
  </Page>,
);
