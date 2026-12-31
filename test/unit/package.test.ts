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
    .map((key) => `await import("@grethel-labs/design${key.slice(1)}");`)
    .join("\n");
  const code = `for (const name of ["window", "document"])
    Object.defineProperty(globalThis, name, { get() { throw new Error(name + " used on import"); } });
  ${load}`;
  execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: root });
});

test("client entries say so for server components", () => {
  for (const key of ["./elements", "./paint", "./themes/plain", "./themes/sketch"]) {
    const entry = entries[key] as { default: string };
    expect(readFileSync(root + entry.default, "utf8")).toMatch(/^"use client";/);
  }
});

test("publint finds nothing wrong with the package", () => {
  execFileSync(process.execPath, [`${root}node_modules/publint/src/cli.js`, "--strict"], {
    cwd: root,
  });
});
