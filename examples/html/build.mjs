// No bundler: copy the page, the style sheets and the pictures to where the server finds them.
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const design = dirname(fileURLToPath(import.meta.resolve("@grethel-labs/design/elements.css")));
mkdirSync("dist/themes", { recursive: true });
for (const file of ["index.html", "count.js"]) cpSync(file, join("dist", file));
for (const file of ["elements.css", "themes/knot.css", "themes/knot"])
  cpSync(join(design, file), join("dist", file), { recursive: true });
