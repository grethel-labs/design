// No bundler: copy the page, the style sheets, the font and the script of the theme to where the server finds them.
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const design = dirname(fileURLToPath(import.meta.resolve("@grethel-labs/design/elements.css")));
mkdirSync("dist/themes", { recursive: true });
for (const file of ["index.html", "count.js"]) cpSync(file, join("dist", file));
for (const file of ["elements.css", "themes/sketch.css", "themes/sketch.js", "themes/sketch"])
  cpSync(join(design, file), join("dist", file), { recursive: true });
