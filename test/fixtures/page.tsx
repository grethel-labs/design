/** @jsxImportSource react */
// A page for contract.test.ts: what a consumer may write, also by mistake.
import "@grethel-labs/design/elements.css";
import { Component, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Inside,
  Page,
  useElement,
  type AnySpec,
  type ListSpec,
  type Routes,
} from "@grethel-labs/design/elements";

const VALUE = "hunter2";
let address = "/start?tab=1";
const listeners = new Set<() => void>();
/** An app with real paths. */
const routes: Routes = {
  current: () => address,
  href: (path) => path,
  go: (path) => app.go(path),
  watch: (tell) => (listeners.add(tell), () => void listeners.delete(tell)),
};
const app = {
  go(to: string) {
    address = to;
    for (const tell of listeners) tell();
  },
};
Object.assign(window, app);

const Part = ({ spec, children }: { spec: AnySpec; children?: ReactNode }) => (
  <p {...useElement(spec)}>
    <Inside of={spec.id}>{children ?? spec.name}</Inside>
  </p>
);

function Secrets() {
  const [typed, type] = useState(VALUE);
  const secret = { kind: "secret", value: typed, share: "value", actions: [] } as const;
  const rows: ListSpec["rows"] = {
    count: 1,
    at: () => ({ ...secret, id: "keys/0", name: "Key 0" }) as AnySpec,
  };
  return (
    <>
      <span {...useElement({ ...secret, id: "token", name: "Token" })} data-around="">
        <input
          type="password"
          aria-label="Token"
          value={typed}
          onChange={(event) => type(event.target.value)}
        />
      </span>
      <Part spec={{ ...secret, id: "pass", kind: "password", name: "Password" }} />
      <Part spec={{ id: "keys", kind: "list", name: "Keys", rows } as ListSpec} />
    </>
  );
}

class Caught extends Component<{ children: ReactNode }, { message?: string }> {
  state = {} as { message?: string };
  static getDerivedStateFromError = (error: Error) => ({ message: error.message });
  render = () =>
    this.state.message ? <p id="caught">{this.state.message}</p> : this.props.children;
}

const german: Record<string, string> = { Problem: "Fehler", Important: "Wichtig" };
const box = document.createElement("div");
box.dataset.glTheme = "plain";
document.body.append(box);
createRoot(box, { onCaughtError: () => undefined }).render(
  <>
    <Button>Without a page</Button>
    <Caught>
      <Part spec={{ id: "lost", kind: "text", name: "Lost" }} />
    </Caught>
    <Page exposed name="App" routes={routes} texts={{ say: (text) => german[text] ?? text }}>
      <Part spec={{ id: "words", kind: "text", name: "Words" }} />
      <Secrets />
      <div data-later="">
        <Part spec={{ id: "later", kind: "section", name: "Later" }}>
          <Part spec={{ id: "later/in", kind: "text", name: "In it" }} />
        </Part>
      </div>
    </Page>
  </>,
);
