/** @jsxImportSource react */
// An app for controls.test.ts: every control in the index, on and off.
import "@grethel-labs/design/elements.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Choice, Dialog, Field, Page, Switch } from "@grethel-labs/design/elements";

const pressed: string[] = [];
Object.assign(window, { pressed });
const OPTIONS = [
  { value: "daily", name: "Daily" },
  { value: "weekly", name: "Weekly" },
  { value: "live", name: "Live", disabled: "The disk is too slow." },
];

function App() {
  const [values, set] = useState({ name: "", token: "", size: "5", plan: "daily", on: false });
  const [open, show] = useState(false);
  const change = (key: string) => (value: string | boolean) =>
    set((before) => ({ ...before, [key]: value }));
  const plan = { options: OPTIONS, value: values.plan, onChange: change("plan") };
  return (
    <>
      <Field
        id="name"
        name="Name"
        value={values.name}
        onChange={change("name")}
        edited={values.name !== ""}
        missing={!values.name && "A name is needed."}
      />
      <Field id="token" name="Token" value={values.token} onChange={change("token")} secret />
      <Field
        id="size"
        name="Size"
        type="number"
        value={values.size}
        onChange={change("size")}
        problem={Number(values.size) > 9 && "At most 9."}
      />
      <Field
        id="region"
        name="Region"
        value="Europe"
        onChange={change("name")}
        disabled="It is set once."
      />
      <Choice id="menu" name="Menu" {...plan} />
      <Choice id="chips" name="Chips" look="chips" {...plan} />
      <Choice id="list" name="List" look="list" {...plan} />
      <Switch id="on" name="On" on={values.on} onChange={change("on")} />
      <Switch
        id="locked"
        name="Locked"
        on
        onChange={() => pressed.push("locked")}
        disabled="It stays on."
      />
      <form onSubmit={(event) => (event.preventDefault(), pressed.push("sent"))}>
        <Button
          id="save"
          name="Save"
          effect="look"
          submit
          onPress={() => pressed.push("save")}
          disabled="Enter a name first."
        />
      </form>
      <Button id="open" name="Open" effect="look" onPress={() => show(true)} />
      <Dialog
        id="sheet"
        name="Sheet"
        open={open}
        onClose={() => show(false)}
        footer={
          <Button
            id="sheet/go"
            name="Go"
            effect="look"
            onPress={() => pressed.push("go")}
            disabled="Not yet."
          />
        }
      >
        <p>Words.</p>
      </Dialog>
      <Button
        id="look"
        name="Look again"
        icon="refresh"
        iconOnly
        effect="look"
        onPress={() => pressed.push("look")}
      />
      <Button
        id="stop"
        name="Stop"
        icon="stop"
        iconOnly
        effect="look"
        onPress={() => pressed.push("stop")}
        disabled="It is not running."
      />
      <Field name="Without a page" value="" onChange={change("name")} />
    </>
  );
}

const box = document.createElement("div");
box.dataset.glTheme = "plain";
document.body.append(box);
createRoot(box).render(
  <Page exposed name="App">
    <App />
  </Page>,
);
