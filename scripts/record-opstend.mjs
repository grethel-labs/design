// Plays the two scenarios in test/parity with the elements of OpsTend and writes down what the page says.
// Needs a clone of OpsTend at the commit in the name of the file: node scripts/record-opstend.mjs
// <clone>/web. Only for the time of the move; the record is what our elements are held to.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { format, resolveConfig } from "prettier";
import { bundled } from "../test/bundle.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const web = resolve(process.argv[2]);
const commit = execFileSync("git", ["-C", web, "rev-parse", "--short=8", "HEAD"], {
  encoding: "utf8",
}).trim();
const browser = await chromium.launch();
await record("opstend.js", `opstend-${commit}.json`);
await record("opstend-actions.js", `opstend-actions-${commit}.json`);
await browser.close();

async function record(entry, name) {
  const { code } = await bundled(join(root, "test/parity", entry), {
    alias: {
      "@opstend": join(web, "src"),
      react: join(root, "node_modules/react"),
      "react-dom": join(root, "node_modules/react-dom"),
      roughjs: join(root, "node_modules/roughjs"),
    },
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", (error) => console.error(error));
  await page.route("**/*", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/app.js")
      return route.fulfill({ contentType: "text/javascript", body: code });
    if (pathname === "/")
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" });
    return route.fulfill({ status: 404 });
  });
  await page.goto("http://localhost/");
  await page.addScriptTag({ url: "/app.js", type: "module" });
  const played = await page.evaluate(() => window.played);
  await page.close();
  const file = join(root, "test/parity", name);
  const options = await resolveConfig(file);
  writeFileSync(file, await format(JSON.stringify(played), { ...options, parser: "json" }));
  console.log(`${Object.keys(played).length} steps written to ${file}`);
}
