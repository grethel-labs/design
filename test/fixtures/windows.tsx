/** @jsxImportSource react */
// An app for windows.test.ts: a dialog, the two questions and the save band.
import "@grethel-labs/design/elements.css";
import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import {
  AskFirst,
  Button,
  Dialog,
  LeaveQuestion,
  hashRoutes,
  Page,
  SaveBand,
  Tabs,
  type ActionResult,
  type Held,
} from "@grethel-labs/design/elements";

const ran: string[] = [];
/** How the next save goes; the test decides. */
const next: { save: (held: Held) => Promise<ActionResult>; keeps: boolean } = {
  /** Whether "Discard" leaves something behind. */
  keeps: false,
  save: async () => ({ ok: true }),
};
Object.assign(window, { ran, next });

const SIDES = ["mail", "log", "time"].map((key) => ({
  key,
  name: `Side ${key}`,
  path: `/settings?tab=${key}`,
}));

function App() {
  const at = useSyncExternalStore(hashRoutes.watch, hashRoutes.current);
  const side = new URLSearchParams(at.split("?")[1]).get("tab") ?? "mail";
  const [app, choose] = useState<string | null>(null);
  const [note, type] = useState("");
  return (
    <>
      <h1>Apps</h1>
      <Button id="open" name="Remove Photos" effect="look" onPress={() => choose("Photos")} />
      <Button
        id="ping"
        name="Ping"
        effect="change"
        asks="It sends one packet to host-b."
        call="POST /api/ping"
        onPress={async () => (ran.push("ping"), { ok: true })}
      />
      <Button
        id="busy"
        name="Copy"
        effect="look"
        busy
        onPress={() => ran.push("pressed while busy")}
      />
      <Dialog
        id="sure"
        name="Remove an app"
        title={app && `Remove ${app}?`}
        open={app !== null}
        onClose={() => choose(null)}
        footer={
          app && (
            <Button id="sure/keep" name="Keep" effect="look" onPress={() => choose(null)}>
              Keep {app}
            </Button>
          )
        }
      >
        <p>{app} stays in the bin for 14 days.</p>
      </Dialog>
      <Tabs id="links" name="Links" current={side} items={SIDES} />
      <Tabs
        id="keys"
        name="Keys"
        current={side}
        items={SIDES}
        onSelect={(key) => hashRoutes.go(`/settings?tab=${key}`)}
      />
      <input aria-label="Note" value={note} onChange={(event) => type(event.target.value)} />
      <div style={{ height: 1500 }} />
      <SaveBand
        id="band"
        changes={note ? 1 : 0}
        values={note}
        save="Save"
        onSave={(held) => next.save(held)}
        onDiscard={() => next.keeps || type("")}
      />
      <AskFirst name="Robo asks" />
      <LeaveQuestion />
    </>
  );
}

const box = document.createElement("div");
box.dataset.glTheme = "plain";
document.body.append(box);
createRoot(box).render(
  <Page exposed name="App" rules={{ asks: { "POST /api/ping": "It sends one packet." } }}>
    <App />
  </Page>,
);
