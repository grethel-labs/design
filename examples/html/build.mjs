// No bundler: copy the page and the style sheet to where the server finds them.
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

mkdirSync("dist", { recursive: true });
copyFileSync("index.html", "dist/index.html");
copyFileSync("count.js", "dist/count.js");
copyFileSync(
  fileURLToPath(import.meta.resolve("@grethel-labs/design/elements.css")),
  "dist/elements.css",
);
