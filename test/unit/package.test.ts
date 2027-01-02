import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const root = fileURLToPath(new URL("../..", import.meta.url));
const { exports: entries } = JSON.parse(readFileSync(`${root}package.json`, "utf8")) as {
  exports: Record<string, string | { default: string }>;
};

test("every module can be loaded on a server, without a page", () => {
  const modules = Object.keys(entries).filter((key) => !/\.\w+$/.test(key));
  expect(modules.length).toBeGreaterThanOrEqual(3);
  const load = modules
    // Base UI asks whether there is a document, which the trap below cannot tell from using one.
    .filter((key) => key !== "./combobox")
    .map((key) => `await import("@grethel-labs/design${key.slice(1)}");`)
    .join("\n");
  const code = `for (const name of ["window", "document"])
    Object.defineProperty(globalThis, name, { get() { throw new Error(name + " used on import"); } });
  ${load}`;
  for (const each of [code, 'await import("@grethel-labs/design/combobox");'])
    execFileSync(process.execPath, ["--input-type=module", "-e", each], { cwd: root });
});

test("client entries say so for server components", () => {
  for (const key of [
    "./elements",
    "./combobox",
    "./data",
    "./drawings",
    "./drawings/diagram",
    "./panel",
    "./paint",
    "./themes/plain",
    "./themes/sketch",
  ]) {
    const entry = entries[key] as { default: string };
    expect(readFileSync(root + entry.default, "utf8")).toMatch(/^"use client";/);
  }
});

test("publint finds nothing wrong with the package", () => {
  execFileSync(process.execPath, [`${root}node_modules/publint/src/cli.js`, "--strict"], {
    cwd: root,
  });
});

test("a page that does not say how it is encoded shows the right signs", () => {
  for (const [key, value] of Object.entries(entries)) {
    if (!key.endsWith(".css")) continue;
    const css = readFileSync(`${root}${value as string}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(
      [...css].filter((sign) => sign.codePointAt(0)! > 127),
      key,
    ).toEqual([]);
  }
});
