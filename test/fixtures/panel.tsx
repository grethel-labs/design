/** @jsxImportSource react */
// An app for panel.test.ts: the pages of a made-up service, whose answers the test holds and changes.
import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/sketch.css";
import { useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Design, Page, useTurns, type ActionResult } from "@grethel-labs/design/elements";
import {
  PanelResult,
  PanelView,
  type Connection,
  type Panel,
  type PanelWords,
} from "@grethel-labs/design/panel";
import { plain } from "@grethel-labs/design/themes/plain";

const PANEL: Panel = {
  pages: [
    {
      id: "topics",
      title: "Topics",
      sections: [
        {
          type: "facts",
          title: "State",
          source: "state",
          items: [
            { key: "today", label: "Messages today", format: "number" },
            { key: "size", label: "Size", format: "bytes" },
            { key: "ok", label: "Answers", format: "bool" },
            { key: "since", label: "Since", format: "datetime" },
            { key: "hosts", label: "Hosts", format: "list" },
            { key: "constructor", label: "Not sent" },
          ],
        },
        {
          type: "table",
          title: "All topics",
          source: "topics",
          key: "topic",
          columns: [
            { key: "topic", label: "Topic" },
            { key: "readers", label: "Readers", format: "number" },
            { key: "closed", label: "Closed", format: "bool" },
          ],
          row_actions: [
            { action: "close", label: "Close", args: { topic: "topic" } },
            { action: "rename", label: "Rename", args: { topic: "topic" } },
            { action: "forbidden", label: "Forbidden", args: {} },
          ],
        },
        {
          type: "actions",
          actions: [
            { action: "add", label: "Add a topic" },
            { action: "state", label: "Only reads" },
            { action: "constructor", label: "Nobody knows it" },
          ],
        },
      ],
    },
    {
      id: "settings",
      title: "Settings",
      sections: [
        { type: "form", source: "settings", submit: "set" },
        { type: "link", label: "Open it", service: "web", port: 443, url: "https://push.example/" },
        { type: "link", label: "Open the other", url: null },
      ],
    },
  ],
  actions: {
    state: { label: "State", read: true },
    forbidden: { label: "Forbidden" },
    close: {
      label: "Close a topic",
      input: { type: "object", properties: { topic: { type: "string" } } },
    },
    rename: {
      label: "Rename a topic",
      input: {
        type: "object",
        properties: {
          topic: { type: "string", title: "Topic" },
          to: { type: "string", title: "New name" },
        },
        required: ["topic", "to"],
      },
    },
    add: {
      label: "Add a topic",
      input: {
        type: "object",
        properties: {
          topic: { type: "string", title: "Topic", description: "Small letters." },
          keep: { type: "integer", title: "Days", default: 7, minimum: 1 },
          password: { type: "string", title: "Password", format: "password" },
          hosts: { type: ["array", "null"], title: "Hosts", items: { type: "string" } },
        },
        required: ["topic"],
      },
    },
    set: {
      label: "Settings of the service",
      input: {
        type: "object",
        properties: {
          limit: { type: "number", title: "Largest file (MB)" },
          level: { enum: ["low", "high"], title: "Level" },
          open: { type: "boolean", title: "Open to all", description: "Without a password." },
          rules: { type: "object", title: "Rules" },
          key: { type: "object", title: "Key", writeOnly: true },
        },
        required: ["level"],
      },
    },
  },
};

const ANSWERS: Record<string, unknown> = {
  state: {
    today: 1248,
    size: 52428800,
    ok: true,
    since: "2026-12-31T12:00:00Z",
    hosts: ["one", "two"],
  },
  topics: [
    { topic: "alerts", readers: 3, closed: true, who: "person", last: "2026-12-31T12:00:00Z" },
    { topic: "garden", readers: 1, closed: false, who: "timer", last: "2026-12-30T12:00:00Z" },
  ],
  settings: { limit: 15, rules: { a: 1 }, key: { hidden: "not-to-be-seen" } },
};

type Mode = "job" | "told" | "throws";
const TEXTS: Record<string, string> = { Yes: "Ja", Cancel: "Abbrechen" };
const texts = { say: (text: string) => TEXTS[text] ?? text };

function App() {
  const box = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState(PANEL);
  const [page, setPage] = useState("topics");
  const [words, setWords] = useState<PanelWords>();
  const [service, setService] = useState("push");
  const [job, setJob] = useState("7");
  const world = useMemo(
    () => ({
      answers: { ...ANSWERS },
      /** Sources that do not answer until `let` is called for them. */
      held: new Set<string>(),
      waiting: [] as { source: string; go: () => void }[],
      asked: [] as string[],
      ran: [] as unknown[],
      removed: [] as (readonly string[])[],
      set: {} as Record<string, string[] | undefined>,
      mode: "job" as Mode,
      changed: new Set<() => void>(),
      denied: new Set<string>(["forbidden"]),
    }),
    [],
  );
  const connection = useMemo<Connection>(
    () => ({
      read: async (source) => {
        world.asked.push(`${service}/${source}`);
        if (world.held.has(source))
          await new Promise<void>((go) => world.waiting.push({ source, go }));
        const answer = world.answers[source];
        if (answer instanceof Error) throw answer;
        // With a place for secrets, if the test gives one.
        return { data: answer, set: world.set[source] };
      },
      run: async (action, input, remove): Promise<ActionResult> => {
        world.ran.push([action, input]);
        world.removed.push(remove);
        if (world.mode === "throws") throw new Error("The service is not there.");
        if (world.mode === "told") return { ok: false, reason: "Told by the app" };
        return { ok: true, job: "7" };
      },
      may: (action) => !world.denied.has(action),
      watch: (changed) => {
        world.changed.add(changed);
        return () => world.changed.delete(changed);
      },
    }),
    [world, service],
  );
  useTurns(box, `${service}/${page}`);
  Object.assign(window, { world, setPanel, setPage, setWords, setService, setJob, PANEL });
  return (
    <div ref={box}>
      <h1>Push</h1>
      <PanelView
        panel={panel}
        page={panel.pages.find(({ id }) => id === page)!}
        connection={connection}
        lang="de"
        words={words}
      />
      <PanelResult
        id={`panel-result/${job}`}
        data={{ done: true }}
        secret={["token"]}
        note="The app keeps no copy."
        onShow={async () => {
          if (world.mode === "throws") throw new Error("It was shown already.");
          return { token: `tk_${job}` };
        }}
      />
    </div>
  );
}

const box = document.createElement("main");
document.title = "App";
document.body.append(box);
createRoot(box).render(
  <Page texts={texts} exposed>
    <Design page theme={plain}>
      <App />
    </Design>
  </Page>,
);
