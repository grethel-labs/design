/** @jsxImportSource react */
// An app for actions.test.ts: what its elements offer, also by mistake.
import "@grethel-labs/design/elements.css";
import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  Page,
  useElement,
  useLeaveQuestion,
  useQuestion,
  useUnsaved,
  type ActionSpec,
  type AnySpec,
  type ControlSpec,
  type ListSpec,
  type Rules,
} from "@grethel-labs/design/elements";
import { act, pageData } from "@grethel-labs/design/assistant";

const SECRET = "hunter2-of-the-app";
const ran: unknown[] = [];
const does = (name: string, more: Partial<ActionSpec> = {}): ActionSpec => ({
  name,
  effect: "look",
  run: async (input) => (ran.push([name, input ?? null]), { ok: true }),
  ...more,
});
const PORTS: ActionSpec["input"] = {
  type: "object",
  required: ["port"],
  properties: {
    port: { type: "integer" },
    mode: { type: "string", enum: ["tcp", "udp"] },
    hosts: { type: "array", items: { type: "string" } },
  },
};
/** An action of the app, in its own hands. */
const approve = does("approve", { effect: "change", by: undefined });
const text = { type: "string" } as const;
const repeats = async (input: unknown) => ({ ok: false, reason: `"${input}" is taken.` }) as const;
const breaks = async (input: unknown) => {
  throw new Error(`cannot use ${input}, the token is ${SECRET}`);
};
const parts: AnySpec[] = [
  { id: "approve", kind: "button", name: "Approve", actions: [approve] },
  {
    id: "erase",
    kind: "button",
    name: "Erase",
    actions: [does("press", { effect: "change", call: "DELETE /api/disks/7" })],
  },
  {
    id: "test",
    kind: "button",
    name: "Test",
    actions: [does("press", { effect: "change", asks: "It asks host-b." })],
  },
  { id: "ports", kind: "field", name: "Ports", actions: [does("set", { input: PORTS })] },
  {
    id: "name",
    kind: "field",
    name: "Name",
    actions: [does("set", { input: text, run: repeats })],
  },
  {
    id: "more",
    kind: "button",
    name: "More than an answer",
    actions: [
      does("press", { run: async () => ({ ok: true, value: SECRET, job: "job-1" }) as never }),
    ],
  },
  {
    id: "token",
    kind: "secret",
    name: "Token",
    value: SECRET,
    actions: [does("set", { input: text }), does("renew", { run: breaks })],
  },
  {
    id: "keys",
    kind: "list",
    name: "Keys",
    rows: {
      count: 1,
      at: () =>
        ({
          id: "keys/0",
          kind: "secret",
          name: "Key",
          value: SECRET,
          actions: [does("set", { run: breaks })],
        }) as ControlSpec,
    },
  } as ListSpec,
];

const Part = ({ spec }: { spec: AnySpec }) => <p {...useElement(spec)}>{spec.name}</p>;

/** A field with a button that shows what is typed. */
function Shown() {
  const [shown, show] = useState(false);
  const [value, type] = useState("");
  const kind = shown ? "field" : "password";
  const actions = [does("save", { run: breaks })];
  const spec = { id: "pass", kind, name: "Password", value, share: "value", actions } as AnySpec;
  return (
    <p {...useElement(spec)}>
      <input
        aria-label="Password"
        type={shown ? "text" : "password"}
        value={value}
        onChange={(event) => type(event.target.value)}
      />
      <button type="button" onClick={() => show(!shown)}>
        Show
      </button>
    </p>
  );
}

/** Its author forgot to say from the start that it is secret. */
function Late() {
  const [secret, turn] = useState(false);
  const kind = secret ? "password" : "field";
  const spec = { id: "late", kind, name: "Late", value: "told too early", actions: [] } as AnySpec;
  return (
    <p {...useElement(spec)}>
      <button type="button" onClick={() => turn(!secret)}>
        Turn
      </button>
    </p>
  );
}

function Form() {
  const [value, type] = useState("");
  const count = value ? 1 : 0;
  useUnsaved({ count, summary: "1 change is not saved.", drop: () => type("") });
  return <input aria-label="Note" value={value} onChange={(event) => type(event.target.value)} />;
}

function Questions() {
  const question = useQuestion();
  const leaving = useLeaveQuestion();
  return (
    <>
      {question && (
        <p id="question">
          {question.sentence}
          <button type="button" onClick={() => void question.answer(true)}>
            Yes
          </button>
        </p>
      )}
      {leaving && (
        <p id="leaving">
          {leaving.count}: {leaving.summaries.join()}
          <button type="button" onClick={leaving.stay}>
            Stay
          </button>
          <button type="button" onClick={leaving.leave}>
            Leave
          </button>
        </p>
      )}
    </>
  );
}

const erase = { calls: /^DELETE /g, reason: "Only you can erase a disk." };
const strict: Rules = { person: [erase] };
function App() {
  const [{ rules, asking }, set] = useState({ rules: strict as Rules | undefined, asking: true });
  const change = (state: { rules?: Rules; asking: boolean }) =>
    flushSync(() => set({ rules: undefined, ...state }));
  Object.assign(window, { app: { set: change, approve, ran, erase, act, pageData } });
  return (
    <Page exposed name="App" rules={rules}>
      <main>
        <h1>App</h1>
        {parts.map((spec) => (
          <Part key={spec.id} spec={spec} />
        ))}
        <Shown />
        <Late />
        <Form />
      </main>
      {asking && <Questions />}
    </Page>
  );
}
const box = document.createElement("div");
box.dataset.glTheme = "plain";
document.body.append(box);
createRoot(box).render(<App />);
