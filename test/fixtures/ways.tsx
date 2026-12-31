/** @jsxImportSource react */
// An app for ways.test.ts: links, navigation and tabs, behind the hash and with real paths.
import "@grethel-labs/design/elements.css";
import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import {
  Copy,
  Dialog,
  FilePick,
  hashRoutes,
  Link,
  NavLink,
  Page,
  Tabs,
  type Routes,
} from "@grethel-labs/design/elements";

const told: string[] = [];
const listeners = new Set<() => void>();
/** An app with real paths, whose router tells by itself. */
const paths: Routes = {
  current: () => location.pathname,
  watch: (tell) => (listeners.add(tell), () => void listeners.delete(tell)),
  href: (path) => path,
  go(path) {
    history.pushState(null, "", path);
    for (const tell of listeners) tell();
  },
};
const real = location.search === "?paths";
const routes = real ? paths : hashRoutes;
Object.assign(window, { told });

const SIDES = ["one", "two", "three", "four", "five", "six"].map((key) => ({
  key,
  name: `Side ${key}`,
  count: key === "two" ? 3 : undefined,
}));

function App() {
  const at = useSyncExternalStore(routes.watch, routes.current).replace(/^#/, "");
  const [side, setSide] = useState("one");
  const [open, show] = useState(false);
  const [value, setValue] = useState("disks check");
  return (
    <>
      <p id="at">{at}</p>
      <Link id="disks" name="Disks" to="/disks" onOpen={() => told.push("closed")} />
      <Link id="help" name="Help" href="https://example.org/help" />
      {/* oxlint-disable-next-line no-script-url */}
      <Link
        id="code"
        name="Code"
        href="javascript:told.push('ran')"
        onOpen={() => told.push("closed")}
      />
      {["//other.example", "/\\other.example", "/\t/other.example", "other", ""].map((to, i) => (
        <Link
          key={to}
          id={`far/${i}`}
          name={`Far ${i}`}
          to={to}
          onOpen={() => told.push("closed")}
        />
      ))}
      <NavLink
        id="nav/jobs"
        name="Jobs and log"
        to="/jobs"
        icon="list"
        current={at === "/jobs"}
        waiting={{ count: 3, words: "3 jobs wait for you" }}
      />
      <Tabs
        id="pages"
        name="Pages"
        current={at === "/log" ? "log" : "jobs"}
        items={[
          { key: "jobs", name: "Jobs", path: "/jobs" },
          { key: "log", name: "Log", path: "/log" },
        ]}
      />
      <Tabs id="sides" name="Sides" current={side} items={SIDES} onSelect={setSide} />
      <Dialog id="sheet" name="Sheet" open={open} onClose={() => show(false)}>
        <Tabs
          id="many"
          name="Many"
          narrow="choose"
          current={side}
          items={SIDES}
          onSelect={setSide}
        />
      </Dialog>
      <button type="button" onClick={() => show(true)}>
        Open
      </button>
      <Copy name="Command" value={value} />
      <button type="button" onClick={() => setValue("disks erase")}>
        Another
      </button>
      <FilePick id="file" name="Import" accept=".json" onFile={(file) => told.push(file.name)} />
      <FilePick
        id="locked"
        name="Restore"
        onFile={(file) => told.push(file.name)}
        disabled="Unlock first."
      />
    </>
  );
}

const box = document.createElement("div");
box.dataset.glTheme = "plain";
document.body.append(box);
createRoot(box).render(
  <Page exposed name="App" routes={routes}>
    <App />
  </Page>,
);
