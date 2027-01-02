// Packs the package, installs it into a copy of every example, builds the example and opens it in
// a browser. Run `npm run build` first. `--work <folder>` says where; default is the system's.
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("..", import.meta.url));
const flag = process.argv.indexOf("--work");
const work = mkdtempSync(join(flag > 0 ? process.argv[flag + 1] : tmpdir(), "design-examples-"));
const PORT = 8772;
const URL_ = `http://localhost:${PORT}/`;
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
const npm = (cwd, ...args) => execFileSync("npm", args, { cwd, env, stdio: "inherit" });

/** Serves a folder of finished files. */
function files(folder) {
  const server = createServer((request, response) => {
    const path = new URL(request.url, URL_).pathname;
    try {
      const file = path === "/" ? "/index.html" : path;
      const body = readFileSync(join(folder, file));
      response.writeHead(200, {
        "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
        "Content-Security-Policy": "default-src 'self'",
      });
      response.end(body);
    } catch {
      response.writeHead(path === "/favicon.ico" ? 204 : 404).end();
    }
  }).listen(PORT);
  return () => new Promise((done) => server.close(done));
}

async function next(folder) {
  const args = [
    join(folder, "node_modules/next/dist/bin/next"),
    "start",
    "-H",
    "localhost",
    "-p",
    String(PORT),
  ];
  const child = spawn(process.execPath, args, { cwd: folder, env, stdio: "inherit" });
  const ended = new Promise((done) => child.once("exit", done));
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(URL_).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((done) => setTimeout(done, 200));
  }
  return () => (child.kill(), ended);
}

const browser = await chromium.launch();
try {
  npm(root, "pack", "--silent", "--pack-destination", work);
  const pack = join(
    work,
    readdirSync(work).find((name) => name.endsWith(".tgz")),
  );
  for (const name of readdirSync(join(root, "examples"))) {
    const folder = join(work, name);
    cpSync(join(root, "examples", name), folder, { recursive: true });
    npm(folder, "install", "--no-audit", "--no-fund", "--loglevel=error", pack);
    // Only an app with diagrams installs what draws them.
    if (existsSync(join(folder, "node_modules/@grethel-labs/excaliplant")))
      throw new Error(`${name}: excaliplant came along, though nothing here needs it.`);
    npm(folder, "run", "build");
    const stop = name === "next" ? await next(folder) : files(join(folder, "dist"));
    try {
      const page = await browser.newPage();
      const problems = [];
      const drawn = [];
      page.on("response", (r) => {
        if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
        else drawn.push(r.url());
      });
      page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text()));
      page.on("pageerror", (error) => problems.push(error.message));
      const first = await (await fetch(URL_)).text();
      if (name === "next" && !first.includes("gl-button-primary"))
        problems.push("The server did not render the button.");
      await page.goto(URL_);
      const button = page.locator(".gl-button-primary");
      await button.click();
      await page.getByText("Pressed 1").waitFor({ timeout: 5000 });
      const fill = await button.evaluate((node) => getComputedStyle(node).backgroundColor);
      const expected = name === "next" ? "rgb(36, 86, 166)" : "rgb(11, 113, 104)";
      if (fill !== expected) problems.push(`The style sheet is missing: ${fill}`);
      const [picture, file] =
        name === "html" ? ["font", /Excalifont/] : ["picture", /triquetra-(light|dark)/];
      if (!drawn.some((url) => file.test(url)))
        problems.push(`The ${picture} of the theme was not loaded.`);
      // The hand-drawn theme, by its own file and in React on a server.
      if (name !== "vite") await page.locator(".gl-ink path").first().waitFor({ timeout: 5000 });
      if (problems.length > 0) throw new Error(`${name}: ${problems.join("\n")}`);
      console.log(`${name}: built, opened, works`);
      await page.close();
    } finally {
      await stop();
    }
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
