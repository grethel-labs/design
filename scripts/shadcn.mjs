// Shows how far src/shadcn is from shadcn/ui, and takes nothing over: npm run shadcn
// It asks ui.shadcn.com, so it is for a person and not part of `npm run check`.
//
// scripts/shadcn holds each file as it was when it was taken over. What has changed there since is what
// somebody has to look at. They change src/shadcn by hand and put the new file into scripts/shadcn.
// `npm run shadcn -- --ours` also shows what differs here.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const STYLE = "base-nova";
const here = fileURLToPath(new URL("shadcn", import.meta.url));
const ours = fileURLToPath(new URL("../src/shadcn", import.meta.url));
const only = process.argv.slice(2);

const diff = (/** @type {string} */ from, /** @type {string} */ to) =>
  spawnSync("git", ["--no-pager", "diff", "--no-index", "--stat", "--patch", from, to], {
    stdio: "inherit",
  }).status;

const now = mkdtempSync(join(tmpdir(), "shadcn-"));
let changed = 0;
for (const file of readdirSync(here)) {
  const name = file.replace(/\.tsx\.txt$/, "");
  const url = `https://ui.shadcn.com/r/styles/${STYLE}/${name}.json`;
  const answer = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  const { files } = await answer.json();
  writeFileSync(join(now, file), files[0].content);
  console.log(`\n${name}: shadcn then and now`);
  if (diff(join(here, file), join(now, file)) === 0) console.log("no change");
  else changed++;
  if (only.includes("--ours")) {
    console.log(`\n${name}: shadcn then and src/shadcn`);
    diff(join(here, file), join(ours, `${name}.tsx`));
  }
}
rmSync(now, { recursive: true });
console.log(changed ? `\n${changed} changed there. Nothing was taken over.` : "\nUp to date.");
