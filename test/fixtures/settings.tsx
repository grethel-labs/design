/** @jsxImportSource react */
// An app for settings.test.ts: one setting of every type, and an assistant that reads and fills them.
import "@grethel-labs/design/elements.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { act, pageData } from "@grethel-labs/design/assistant";
import { Button, Choice, Page, Setting, type FormState } from "@grethel-labs/design/elements";

const PLANS = [
  { value: "daily", name: "Täglich" },
  { value: "weekly", name: "Wöchentlich" },
  { value: "live", name: "Laufend", disabled: "The disk is too slow." },
];
const DAYS = [
  { value: "sat", name: "Saturday" },
  { value: "sun", name: "Sunday" },
  { value: "mon", name: "Monday", disabled: "Not on workdays." },
];
const START = {
  host: "attic",
  keep: "14",
  at: "02:00",
  on: false,
  plan: "daily",
  ports: ["80"] as string[],
  days: ["sun"] as string[],
  key: undefined as string | undefined,
};

function App() {
  const [values, set] = useState(START);
  Object.assign(window, { values, act, pageData });
  const to =
    <K extends keyof typeof START>(key: K) =>
    (value: (typeof START)[K]) =>
      set((before) => ({ ...before, [key]: value }));
  const plan = { options: PLANS, value: values.plan, onChange: to("plan") };
  const state: FormState = {
    edited: values.keep !== START.keep,
    problem: Number(values.keep) > 99 && "At most 99.",
  };
  return (
    <>
      <Setting
        id="host"
        name="Host name"
        help="Others find it by this name."
        origin="Set by you."
        type="text"
        value={values.host}
        onChange={to("host")}
        missing={!values.host && "A name is needed."}
      />
      <Setting
        id="keep"
        name="Keep"
        type="number"
        value={values.keep}
        onChange={to("keep")}
        {...state}
      />
      <Setting id="at" name="Begins at" type="time" value={values.at} onChange={to("at")} />
      <Setting id="on" name="Running" type="yes-no" value={values.on} onChange={to("on")} />
      <Setting id="plan" name="Backup" type="choice" {...plan} />
      <Setting id="plan-list" name="Backup, as a list" type="choice" look="list" {...plan} />
      <Setting id="ports" name="Ports" type="list" value={values.ports} onChange={to("ports")} />
      <Setting
        id="days"
        name="Days"
        type="list"
        options={DAYS}
        value={values.days}
        onChange={to("days")}
      />
      <Setting
        id="key"
        name="Key"
        type="secret"
        set
        changed="3 days ago"
        typed={values.key}
        onTyped={to("key")}
      >
        <Button id="key/change" name="Change" effect="draft" onPress={() => to("key")("")} />
      </Setting>
      <Setting id="version" name="Version" type="read" value="4.2" />
      <Setting
        id="region"
        name="Region"
        type="text"
        value="Europe"
        onChange={to("host")}
        disabled="It is set once."
      />
      <Choice id="menu" name="Menu" {...plan} />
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
