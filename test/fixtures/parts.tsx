/** @jsxImportSource react */
// A page for parts.test.ts: the parts of a page as an app writes them.
import "@grethel-labs/design/elements.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BigFact,
  Fact,
  Facts,
  Groups,
  List,
  Loading,
  Meter,
  Note,
  Page,
  Section,
  Table,
  Text,
} from "@grethel-labs/design/elements";

const apps = [
  { id: "photos", name: "Photos", group: "Running" },
  { id: "music", name: "Music", group: "Stopped" },
  { id: "notes", name: "Notes", group: "Running" },
];
type App = (typeof apps)[number];
const way = {
  items: apps,
  idOf: (app: App) => app.id,
  nameOf: (app: App) => app.name,
  stateOf: (app: App) => (app.group === "Stopped" ? ("off" as const) : undefined),
};

function App() {
  const [opened, open] = useState(0);
  const [loads, load] = useState(true);
  return (
    <>
      <Section id="apps" name="Apps">
        <Table
          id="table"
          name="All apps"
          {...way}
          columns={[
            { key: "name", name: "App", head: true, cell: (app) => app.name },
            { key: "group", name: "State", cell: (app) => app.group },
          ]}
        />
        <Groups
          id="groups"
          name="Apps by state"
          {...way}
          groupOf={(app) => app.group}
          groupName={(group) => `Apps: ${group}`}
          heading={(group, items) => `${group} (${items.length})`}
          openAtFirst={(items) => items[0]!.group === "Running"}
        >
          {(app) => app.name}
        </Groups>
        <List id="none" name="Backups" {...way} items={[]} empty="No backups yet.">
          {(app) => app.name}
        </List>
      </Section>
      <Section id="about" name="About" title="About this app" level={3}>
        <Facts>
          <Fact id="version" name="Version" value="1.4.2" />
          <Fact name="Only shown" value="not in the index" />
        </Facts>
        <Meter id="disk" name="Disk" value={95} max={100} />
        <Meter id="tape" name="Tape" max={100} />
        <Text id="sentence" name="Sentence">
          It runs.
        </Text>
        <Note id="note">Restart it soon.</Note>
        <BigFact id="jobs" name="Jobs" value={String(opened)} onOpen={() => open((n) => n + 1)} />
      </Section>
      {loads && <Loading />}
      <button type="button" onClick={() => load(false)}>
        Loaded
      </button>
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
