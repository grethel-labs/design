/** @jsxImportSource react */
// Every element in every state. The gallery shows them; test/unit/html.test.ts compares them with
// the HTML in docs/html.md. The dialog is written with its classes: React opens its own by script.
import { useState, type ReactElement } from "react";
import { labyrinth, mandala, plait, seedOf } from "@grethel-labs/design/patterns";
import { Combobox } from "@grethel-labs/design/combobox";
import {
  Change,
  Effects,
  Excerpt,
  Measure,
  Trend,
  type EffectItem,
  type TrendPoint,
} from "@grethel-labs/design/data";
import { Beat, Flow, HostBox, Stations, Timeline } from "@grethel-labs/design/drawings";
import { Diagram } from "@grethel-labs/design/drawings/diagram";
import {
  BigFact,
  Button,
  Choice,
  ColourPick,
  Copy,
  Empty,
  Fact,
  Facts,
  Field,
  FilePick,
  Ground,
  Groups,
  Icon,
  Link,
  List,
  Loading,
  Meter,
  NavLink,
  Note,
  PatternPick,
  SaveBand,
  Section,
  Setting,
  Slider,
  State,
  Switch,
  Table,
  Tabs,
  Text,
  Tint,
  type Option,
  type Column,
  type PatternValue,
} from "@grethel-labs/design/elements";
import { ServicePanel } from "./panel";

/** Makes an id for one place in the page: the gallery shows every example several times. */
export type Id = (name: string) => string;

export const PATTERNS = [mandala, labyrinth, plait];

const button: Record<string, ReactElement> = {
  "button/plain": <Button>Open</Button>,
  "button/primary": <Button look="primary">Save</Button>,
  "button/danger": <Button look="danger">Remove</Button>,
  "button/quiet": <Button look="quiet">Cancel</Button>,
  "button/pressed": <Button pressed>Day</Button>,
  "button/busy": <Button busy>Saving</Button>,
  "button/off": <Button disabled="Enter a name first.">Save</Button>,
  "button/small": <Button small>Details</Button>,
  "button/icon": <Button icon="refresh">Look again</Button>,
  "button/icon-only": <Button icon="close" iconOnly name="Close" look="quiet" />,
  "button/submit": (
    <Button submit look="primary">
      Send
    </Button>
  ),
  "button/long": (
    <Button>
      Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenaufbewahrungsschrank wieder öffnen
    </Button>
  ),
};

const nothing = () => undefined;
const field: Record<string, ReactElement> = {
  "field/plain": (
    <Field name="Name" value="" onChange={nothing} help="This is how others see it." />
  ),
  "field/problem": (
    <Field
      name="Port"
      value="99999"
      onChange={nothing}
      inputMode="numeric"
      problem="Enter a number from 1 to 65535."
    />
  ),
  "field/missing": (
    <Field name="Address" value="" onChange={nothing} missing="An address is still needed." />
  ),
  "field/off": (
    <Field
      name="Region"
      value="Europe"
      onChange={nothing}
      disabled="It is set when the app is installed."
    />
  ),
  "field/lines": (
    <Field name="Settings" value={"mode: daily\nkeep: 14"} onChange={nothing} lines={3} mono />
  ),
};

const PLANS: Option[] = [
  { value: "daily", name: "Daily", help: "Every night at two." },
  { value: "weekly", name: "Weekly", help: "On Sundays." },
  { value: "live", name: "Live", disabled: "The disk is too slow for it." },
];
/** Many of them, so the list scrolls. */
const SERVERS = ["attic", "cellar", "garden", "kitchen", "office", "porch", "shed"].map((name) => ({
  value: name,
  name,
  help: name === "attic" ? "Keeps the photos" : undefined,
  disabled: name === "cellar" && "It is off.",
}));
/** Chosen in the gallery, so it can be tried. */
function Server({ name }: { name: string }) {
  const [server, choose] = useState("garden");
  return <Combobox name={name} options={SERVERS} value={server} onChange={choose} />;
}
const choice: Record<string, ReactElement> = {
  "choice/menu": <Choice name="Backup" options={PLANS} value="daily" onChange={nothing} />,
  "choice/chips": (
    <Choice look="chips" name="Backup" options={PLANS} value="daily" onChange={nothing} />
  ),
  "choice/list": (
    <Choice look="list" name="Backup" options={PLANS} value="daily" onChange={nothing} />
  ),
  "choice/search": <Server name="Server" />,
  "choice/search-off": (
    <Combobox
      name="Place"
      options={SERVERS}
      value="attic"
      onChange={nothing}
      disabled="It is set once."
    />
  ),
  "choice/off": (
    <Choice
      look="chips"
      name="Backup"
      options={PLANS.slice(0, 2)}
      value="weekly"
      onChange={nothing}
      disabled="Only an administrator can change this."
    />
  ),
};
const switches: Record<string, ReactElement> = {
  "switch/on": <Switch name="Start with the machine" on onChange={nothing} />,
  "switch/no": <Switch name="Reachable from outside" on={false} onChange={nothing} />,
  "switch/off": (
    <Switch name="Encrypted" on onChange={nothing} disabled="This cannot be turned off again." />
  ),
};

/** Chosen in the gallery, so it can be tried: for these two alone. */
function Coloured({ name }: { name: string }) {
  const [colour, set] = useState("#6a3fc4");
  return (
    <>
      <ColourPick name={name} value={colour} onChange={set} />
      <Tint colour={colour}>
        <Button look="primary">Listen</Button> <Button pressed>Loud</Button>
      </Tint>
    </>
  );
}
const colours: Record<string, ReactElement> = {
  "colour/pick": <Coloured name="Colour of the music" />,
  "colour/off": (
    <ColourPick name="Colour" value="" onChange={nothing} disabled="Everyone here shares one." />
  ),
};

/** An app of its own colour, with a pattern made from its name. */
function Patterned({ name }: { name: string }) {
  const [value, set] = useState<PatternValue>({
    pattern: "mandala",
    seed: seedOf(name),
    density: 2,
    strength: 80,
  });
  return (
    <>
      <PatternPick name={name} patterns={PATTERNS} value={value} onChange={set} />
      <Tint colour="#b3245f">
        <Ground {...value} pattern={PATTERNS.find((one) => one.name === value.pattern)}>
          <div className="head">
            <Text>
              Photos, <Link to="/photos">12,480 pictures</Link>
            </Text>
          </div>
        </Ground>
      </Tint>
    </>
  );
}
const patterns: Record<string, ReactElement> = {
  "pattern/pick": <Patterned name="Pattern of the photos" />,
  "pattern/high": (
    <Ground pattern={labyrinth} seed="garden">
      <div className="high">
        <Text>A part that is higher than wide: the pattern runs out softly.</Text>
      </div>
    </Ground>
  ),
  "pattern/off": (
    <PatternPick
      name="Pattern"
      patterns={PATTERNS}
      value={{ pattern: "", seed: 1, density: 3, strength: 60 }}
      onChange={nothing}
      disabled="Everyone here shares one."
    />
  ),
};
/** Chosen in the gallery, so it can be tried. */
function Loud({ name }: { name: string }) {
  const [value, set] = useState(40);
  return <Slider name={name} value={value} onChange={set} help="For every room." />;
}
const sliders: Record<string, ReactElement> = {
  "slider/plain": <Loud name="Loudness" />,
  "slider/words": <Slider name="Quality" max={2} value={1} says="good" onChange={nothing} />,
  "slider/off": <Slider name="Bass" value={20} onChange={nothing} disabled="Nothing plays." />,
};

const links: Record<string, ReactElement> = {
  "link/text": (
    <Text>
      The disk is full: <Link to="/disks">look at the disks</Link> or read{" "}
      <Link href="https://example.org/help">what helps</Link>
    </Text>
  ),
  "link/alone": (
    <Link to="/log" look="alone" icon="list">
      The whole log
    </Link>
  ),
  "link/button": (
    <Link to="/disks/new" look="primary">
      Add a disk
    </Link>
  ),
};
const areas = (
  <>
    <NavLink name="Overview" to="/" icon="overview" current />
    <NavLink
      name="Jobs and log"
      to="/jobs"
      icon="list"
      waiting={{ count: 3, words: "3 jobs wait for you" }}
    />
  </>
);
const navigation: Record<string, ReactElement> = {
  "nav/areas": areas,
  "nav/short": (
    <NavLink
      name="Jobs and log"
      short="Jobs"
      to="/jobs"
      icon="list"
      current
      waiting={{ count: 3, words: "3 jobs wait for you" }}
    />
  ),
};
const SIDES = [
  { key: "all", name: "All" },
  { key: "open", name: "Open", count: 3 },
  { key: "done", name: "Done" },
];
const tabs = (id: Id): Record<string, ReactElement> => ({
  "tabs/paths": (
    <Tabs
      name={id("Jobs")}
      current="open"
      items={SIDES.map((side) => ({ ...side, path: `/jobs/${side.key}` }))}
    />
  ),
  "tabs/in-place": <Tabs name="Jobs" current="open" items={SIDES} onSelect={nothing} />,
  "tabs/choose": (
    <Tabs name="Jobs" current="open" items={SIDES} onSelect={nothing} narrow="choose" />
  ),
});
const copies: Record<string, ReactElement> = {
  "copy/line": <Copy name="Command" value="disks check --all" />,
  "copy/block": <Copy name="Settings" value={"mode: daily\nkeep: 14"} block />,
};
const files: Record<string, ReactElement> = {
  "file/plain": <FilePick name="Choose a file" accept=".json" onFile={nothing} />,
};

const settings = (id: Id): Record<string, ReactElement> => ({
  "setting/text": (
    <Setting
      id={id("host")}
      name="Host name"
      help="Others find it by this name."
      type="text"
      value="attic"
      onChange={nothing}
      origin="Set by you."
    />
  ),
  "setting/yes-no": (
    <Setting
      id={id("start")}
      name="Start with the machine"
      type="yes-no"
      value
      onChange={nothing}
    />
  ),
  "setting/choice": (
    <Setting
      id={id("backup")}
      name="Backup"
      type="choice"
      options={PLANS}
      value="daily"
      onChange={nothing}
      disabled="Only an administrator can change this."
    />
  ),
  "setting/several": (
    <Setting
      id={id("days")}
      name="Days"
      type="list"
      options={[
        { value: "sat", name: "Saturday" },
        { value: "sun", name: "Sunday" },
      ]}
      value={["sun"]}
      onChange={nothing}
    />
  ),
  "setting/secret": (
    <Setting id={id("key")} name="Key" type="secret" set changed="3 days ago">
      <Button small>Change</Button>
    </Setting>
  ),
  "setting/read": <Setting id={id("version")} name="Version" type="read" value="4.2" />,
});

const state: Record<string, ReactElement> = {
  "state/ok": <State tone="ok">running</State>,
  "state/warn": <State tone="warn">3 days old</State>,
  "state/bad": <State tone="bad">not reachable</State>,
  "state/info": <State tone="info">waiting</State>,
  "state/idle": <State>off</State>,
  "state/plain": <State tone="plain">version 4</State>,
};

const card: Record<string, ReactElement> = {
  "card/plain": (
    <Section title="Storage" level={3}>
      <p>120 GB of 400 GB are in use.</p>
    </Section>
  ),
  "card/main": (
    <Section title="Photos" level={3} main action={<State tone="ok">running</State>}>
      <p>The last backup is from today, 02:10.</p>
    </Section>
  ),
  "card/sub": (
    <Section title="Backups" level={3} sub="Every night at two">
      <p>14 are kept.</p>
    </Section>
  ),
};

interface App {
  key: string;
  name: string;
  state: "running" | "stopped";
  memory: string;
}
const APPS: App[] = [
  { key: "photos", name: "Photos", state: "running", memory: "1,240 MB" },
  { key: "wiki", name: "Wiki", state: "stopped", memory: "0 MB" },
];
const apps = {
  name: "Apps",
  items: APPS,
  idOf: (app: App) => app.key,
  nameOf: (app: App) => app.name,
};
const Running = ({ app }: { app: App }) => (
  <State tone={app.state === "running" ? "ok" : "bad"}>{app.state}</State>
);
const columns: Column<App>[] = [
  { key: "app", name: "App", head: true, cell: (app) => app.name },
  { key: "state", name: "State", cell: (app) => <Running app={app} /> },
  { key: "memory", name: "Memory", numbers: true, cell: (app) => app.memory },
];
const WIDE: Column<App>[] = [
  ...columns,
  { key: "address", name: "Address", cell: (app) => `${app.key}.internal.example.org` },
  { key: "backup", name: "Last backup", cell: () => "today, 02:10" },
  { key: "room", name: "Speicherplatzverbrauch", numbers: true, cell: () => "120,000 MB" },
];

const table = (id: Id): Record<string, ReactElement> => ({
  "table/plain": <Table id={id("apps")} {...apps} columns={columns} />,
  "table/six": <Table id={id("six")} {...apps} columns={WIDE} />,
  "table/card": (
    <Section title={id("Apps in a card")} flush>
      <Table
        id={id("in-card")}
        {...apps}
        columns={[
          {
            key: "app",
            name: "App",
            cell: (app) => (
              <>
                <b>{app.name}</b> <span className="gl-sub">on the machine in the attic</span>
              </>
            ),
          },
          ...columns.slice(1),
        ]}
      />
    </Section>
  ),
  "table/empty": (
    <Table id={id("none")} {...apps} items={[]} columns={columns} empty="No apps yet." />
  ),
});

const list = (id: Id): Record<string, ReactElement> => ({
  "list/plain": (
    <List id={id("list")} {...apps}>
      {(app) => (
        <>
          <span>{app.name}</span>
          <Running app={app} />
        </>
      )}
    </List>
  ),
  "list/groups": (
    <Groups
      id={id("groups")}
      {...apps}
      groupOf={(app) => app.state}
      groupName={(group) => `Apps that are ${group}`}
      heading={(group, { length }) => <span>{`${group}: ${length}`}</span>}
      openAtFirst={([app]) => app!.state === "running"}
    >
      {(app) => <span>{app.name}</span>}
    </Groups>
  ),
});

const facts: Record<string, ReactElement> = {
  "fact/plain": (
    <Facts>
      <Fact name="Version" value="4.2" />
      <Fact name="Address">
        <a href="https://photos.example.org">photos.example.org</a>
      </Fact>
    </Facts>
  ),
  "fact/big": <BigFact name="Apps" value="24" hint="2 need you" />,
  "fact/meter": <Meter name="Memory" value={12} max={32} />,
  "fact/meter-warn": <Meter name="Storage" value={320} max={400} />,
  "fact/meter-bad": <Meter name="Backups" value={39} max={40} />,
  "fact/meter-unknown": <Meter name="Processor" max={100} />,
};

const texts: Record<string, ReactElement> = {
  "text/plain": <Text>Updates come in the night.</Text>,
  "text/link": (
    <Text>
      The rules are in <a href="https://photos.example.org/rules">the handbook</a>.
    </Text>
  ),
  "text/quiet": <Text quiet>Last looked at 02:10.</Text>,
  "note/info": <Note tone="info">The app restarts once.</Note>,
  "note/ok": <Note tone="ok">The backup can be read.</Note>,
  "note/warn": <Note>This backup is 3 days old.</Note>,
  "note/bad": (
    <Note tone="bad" alert>
      The disk is full.
    </Note>
  ),
  "icon/plain": <Icon name="server" />,
};

const places: Record<string, ReactElement> = {
  "place/empty": (
    <Empty>
      <h3>No apps yet</h3>
      <p>Get the first one from the catalogue.</p>
      <Button look="primary">Open the catalogue</Button>
    </Empty>
  ),
  "place/loading": <Loading>Loading photos</Loading>,
};

const dialog = (id: Id): Record<string, ReactElement> => ({
  "dialog/plain": (
    <dialog className="gl-dialog" id={id("sure")} aria-labelledby={id("sure-title")}>
      <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
      <form method="dialog">
        <header className="gl-dialog-head">
          <h2 id={id("sure-title")}>Remove photos?</h2>
        </header>
        <div className="gl-dialog-body">
          <p>The data stays in the bin for 14 days. Until then you can bring it back.</p>
        </div>
        <footer className="gl-dialog-foot">
          <Button submit>Keep</Button>
          <Button submit look="danger">
            Remove photos
          </Button>
        </footer>
      </form>
    </dialog>
  ),
});

const band = (id: Id): Record<string, ReactElement> => ({
  "band/typed": (
    <SaveBand
      id={id("typed")}
      name={id("Unsaved changes")}
      changes={2}
      values={null}
      unsent={0}
      save="Save"
      onSave={async () => ({ ok: true })}
      onDiscard={nothing}
    >
      the app restarts once
    </SaveBand>
  ),
  "band/saved": (
    <SaveBand
      id={id("saved")}
      name={id("Settings")}
      changes={0}
      values={null}
      save="Save"
      status="Saved."
      onDiscard={nothing}
      onClose={nothing}
    />
  ),
});

/** One value every ten minutes for a day. */
const day = (value: (i: number) => number | null): TrendPoint[] =>
  Array.from({ length: 145 }, (_, i) => {
    const minutes = 14 * 60 + i * 10;
    const two = (n: number) => String(n).padStart(2, "0");
    const short = `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`;
    return { at: `${i < 60 ? "yesterday" : "today"}, ${short}`, short, value: value(i) };
  });
const wave = (i: number) => Math.round(18 + 9 * Math.sin(i / 11) + 4 * Math.sin(i * 1.7));
const stopped: EffectItem[] = Array.from({ length: 12 }, (_, i) => ({
  kind: "stops",
  name: `App ${i + 1}`,
  time: "about 2 min",
}));
const data = (id: Id): Record<string, ReactElement> => ({
  "data/measure": (
    <Measure
      name="Storage"
      value={212}
      max={480}
      unit="GB"
      bad="high"
      limitName="Room for"
      lang="en"
    />
  ),
  "data/measure-nearly": (
    <Measure
      {...{ id: id("memory"), name: "Memory", value: 27, max: 32, unit: "GB", bad: "high" }}
      word="full in 3 days"
      note="Photos take most of it."
      lang="en"
    />
  ),
  "data/measure-over": (
    <Measure name="Backups" value={61} max={50} unit="GB" bad="high" lang="en" />
  ),
  "data/measure-low": (
    <Measure name="Battery of the door" value={18} max={100} unit="%" bad="low" lang="en" />
  ),
  "data/measure-unknown": (
    <Measure name="Storage in the attic" value={null} max={480} unit="GB" bad="high" lang="en" />
  ),
  "data/trend": (
    <Trend
      {...{ id: id("load"), name: "Load", unit: "%", lang: "en" }}
      points={day((i) => (i === 74 ? 92 : wave(i)))}
      limit={{ name: "Limit", at: 80 }}
    />
  ),
  "data/trend-gap": (
    <Trend
      name="Room"
      unit="%"
      points={day((i) => (i > 62 && i < 92 ? null : 41 + i / 6))}
      lang="en"
    />
  ),
  "data/trend-far": (
    <Trend name="Answer" unit="ms" points={day((i) => (i === 97 ? 4180 : wave(i)))} lang="en" />
  ),
  "data/trend-one": (
    <Trend
      name="Warmth"
      unit="°C"
      points={[{ at: "today, 13:50", short: "13:50", value: -4 }]}
      lang="en"
    />
  ),
  "data/trend-none": <Trend name="Visits" points={[]} />,
  "data/excerpt": (
    <Excerpt
      {...{ id: id("log"), name: "Update of the wiki", from: "wiki, today 14:06", lang: "en" }}
      before={1841}
      lines={[
        { n: 1842, text: "14:02:12 wiki: changes the database, step 3 of 7" },
        { n: 1843, mark: "warn", text: "14:02:40 wiki: step 3 takes longer than expected" },
        { skip: 212 },
        { n: 2056, text: ["14:06:02 wiki: connects as wiki, password ", { secret: true }] },
        {
          n: 2057,
          mark: "bad",
          text: "14:06:02 wiki: ERROR no space left on /data (0 B free)",
          note: "It stopped here: there was no room left.",
        },
        { n: 2058, text: "14:06:03 wiki: starts the old version again" },
      ]}
      after={17}
    />
  ),
  "data/excerpt-empty": <Excerpt name="Log of the door" lines={[]} empty="The log is empty." />,
  "data/change": (
    <Change
      {...{ id: id("settings"), name: "Settings of the wiki", same: 14, lang: "en" }}
      rows={[
        { name: "Memory", from: "4 GB", to: "8 GB", note: "4 GB more" },
        {
          name: "Image",
          from: "registry.example/wiki/server:2.4.1-alpine",
          to: "registry.example/wiki/server:2.5.0-alpine",
        },
        { name: "Address at home", to: "wiki.example" },
        { name: "Old port", from: "8080" },
        { name: "Password", from: { secret: true }, to: { secret: true } },
        { name: "Description", from: "", to: "Wiki of the family" },
      ]}
    />
  ),
  "data/change-none": <Change name="Settings of the door" rows={[]} />,
  "data/effects": (
    <Effects
      {...{ id: id("effects"), name: "What the update touches", lang: "en" }}
      items={[
        { kind: "stays", name: "Photos", note: "run on another machine" },
        { kind: "stops", name: "Wiki", note: "starts twice", time: "about 3 min" },
        { kind: "gone", name: "Drafts", note: "what is not saved in the wiki" },
        { kind: "changes", name: "Database of the wiki" },
        { kind: "new", name: "Backup from before", note: "1.2 GB, kept for 14 days" },
      ]}
      back="With the backup from before, for 14 days."
    />
  ),
  "data/effects-many": (
    <Effects
      {...{ id: id("restart"), name: "What the restart touches", lang: "en" }}
      items={[
        { kind: "unknown", name: "Printer", note: "has not answered since Monday" },
        ...stopped,
      ]}
    />
  ),
  "data/effects-none": <Effects name="What the new name touches" items={[]} />,
});

const running = { tone: "ok", word: "running" } as const;
const done = { tone: "ok", word: "done" } as const;
const drawings = (id: Id): Record<string, ReactElement> => ({
  "drawing/flow": (
    <Flow
      label="Two sensors send to the broker, and the house reads from it"
      stages={[
        {
          things: [
            { key: "door", name: "Door", note: "battery 80 %" },
            { key: "yard", name: "Yard", note: "battery 35 %" },
          ],
        },
        {
          by: "MQTT",
          things: [
            {
              key: "broker",
              name: "Broker",
              note: "on the small server",
              state: running,
              to: { id: id("drawn/broker"), path: "/apps/broker" },
            },
          ],
        },
        {
          by: "reads",
          things: [{ key: "house", name: "House", state: { tone: "warn", word: "slow" } }],
        },
      ]}
    />
  ),
  "drawing/steps": (
    <Flow
      label="The job was looked at and approved by Anna, runs now and is checked at the end"
      stages={[
        { things: [{ key: "look", name: "Look at it", state: done }] },
        { things: [{ key: "yes", name: "Approve", note: "Anna, 14:02", state: done }] },
        { things: [{ key: "run", name: "Run", state: { tone: "info", word: "runs" } }] },
        { things: [{ key: "check", name: "Check" }] },
      ]}
    />
  ),
  "drawing/machine": (
    <HostBox
      label="The small server runs Photos and Wiki"
      host={{
        key: "small",
        name: "Small server",
        note: "in the cellar",
        to: { path: "/servers/small" },
      }}
      inside={[
        { key: "photos", name: "Photos", state: running },
        { key: "wiki", name: "Wiki", state: running, to: { path: "/apps/wiki" } },
      ]}
    />
  ),
  "drawing/switch": (
    <HostBox
      label="Nothing is on the switch in the workshop"
      kind="switch"
      host={{ key: "switch", name: "Switch in the workshop", note: "8 ports" }}
      inside={[]}
    />
  ),
  "drawing/cloud": (
    <HostBox
      label="A rented server runs the public entry"
      kind="cloud"
      host={{ key: "rented", name: "Rented server", note: "elsewhere" }}
      inside={[{ key: "entry", name: "Public entry" }]}
    />
  ),
  "drawing/diagram": (
    <Diagram
      label="Two sensors send to the broker; the house reads from it"
      source={`@startuml
[Door] --> [Broker] : sends
[Yard] --> [Broker] : sends
[House] --> [Broker] : reads
@enduml`}
    />
  ),
  "drawing/timeline": (
    <Timeline
      label="Restarted by itself today at 14:02, changed by Anna yesterday, installed on Monday"
      events={[
        {
          key: "3",
          when: "today, 14:02",
          by: "system",
          name: "Restarted",
          note: "a check failed three times",
          state: done,
        },
        { key: "2", when: "yesterday, 18:20", by: "person", name: "Port changed", note: "Anna" },
        { key: "1", when: "Monday", by: "person", name: "Installed", note: "Anna" },
        { key: "0", when: "before that", name: "Backup moved", note: "nobody noted who" },
      ]}
    />
  ),
  "drawing/stations": <Stations done={2} total={4} label="Steps" />,
  "drawing/stations-done": <Stations done={4} total={4} label="Checks" />,
  "drawing/beat": <Beat done={7} total={10} label="Files" />,
  "drawing/beat-many": <Beat done={999} total={1000} label="Rows" />,
});

export const groups = (id: Id): Record<string, Record<string, ReactElement>> => ({
  Button: button,
  Field: field,
  Choice: choice,
  Colour: colours,
  Pattern: patterns,
  Slider: sliders,
  Switch: switches,
  Setting: settings(id),
  Link: links,
  "Navigation link": navigation,
  Tabs: tabs(id),
  Copy: copies,
  "File from this device": files,
  State: state,
  Card: card,
  Table: table(id),
  List: list(id),
  Facts: facts,
  "Text and notes": texts,
  "Empty and loading": places,
  "Save band": band(id),
  Data: data(id),
  Drawing: drawings(id),
  Panel: { "panel/service": <ServicePanel id={id("panel/service")} /> },
  Dialog: dialog(id),
});
