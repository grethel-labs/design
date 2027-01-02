// Builds dist/: modules and types with tsc, then the style sheets and the schema from the sources.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { utilities } from "./tailwind.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = join(root, "src");
const dist = join(root, "dist");
const read = (...path) => readFileSync(join(src, ...path), "utf8");
const has = (...path) => existsSync(join(src, ...path));

rmSync(dist, { recursive: true, force: true });
execFileSync(
  process.execPath,
  [join(root, "node_modules/typescript/bin/tsc"), "-p", "tsconfig.build.json"],
  {
    cwd: root,
    stdio: "inherit",
  },
);
const { checkTheme, declarations, LAYERS, themeCss, themeSchema } = await import(
  new URL("../dist/contract/index.js", import.meta.url).href
);

const themes = readdirSync(join(src, "themes")).map((name) => {
  const file = JSON.parse(read("themes", name, "theme.json"));
  const problems = checkTheme(file);
  if (file.name !== name) problems.push({ at: "name", message: `The folder is called ${name}.` });
  if (problems.length > 0)
    throw new Error(
      `${name}:\n${problems.map(({ at, message }) => `  ${at}: ${message}`).join("\n")}`,
    );
  const fonts = has("themes", name, "fonts.css") ? read("themes", name, "fonts.css") : "";
  return { file, fonts, rules: read("themes", name, "theme.css") };
});

// A browser that loads the modules as they are may not know JSON modules: the colours go into the script.
const JSON_IMPORT = /^import file from "\.\/theme\.json" with \{ type: "json" \};$/m;
for (const { file } of themes) {
  const entry = join(dist, "themes", file.name, "index.js");
  const code = readFileSync(entry, "utf8");
  if (!JSON_IMPORT.test(code)) throw new Error(`${file.name}: index.ts does not read theme.json.`);
  const colours = JSON.stringify({ colours: file.colours });
  writeFileSync(
    entry,
    code.replace(JSON_IMPORT, () => `const file = ${colours};`),
  );
  rmSync(join(dist, "themes", file.name, "theme.json"));
}
const plain = themes.find(({ file }) => file.name === "plain");

/** An area with a theme, and an area inside it that only chooses light or dark. */
const AREA = ":is([data-gl-theme], [data-gl-theme] [data-gl-scheme])";

/** An entry of its own: what it needs is in no other file. */
const DIAGRAM = "diagram.css";
const styles = (folder) =>
  readdirSync(join(src, folder), { recursive: true })
    .filter((path) => path.endsWith(".css") && path !== DIAGRAM)
    .sort()
    .map((path) => read(folder, path).trim());
const elements = [
  ...styles("elements"),
  ...styles("combobox"),
  ...styles("data"),
  ...styles("drawings"),
  ...styles("panel"),
  await utilities(join(src, "shadcn")),
].join("\n\n");

writeFileSync(
  join(dist, "elements.css"),
  `${LAYERS}
@layer gl.elements {
${elements}
}
@layer gl.plain {
${AREA} {
${declarations(plain.file)}
}
${plain.rules.trim()}
}
`,
);

/** For pages without a bundler: one file with the theme and the painter, which starts by itself. */
async function standalone(name) {
  const code = `import { paint } from "${join(dist, "paint/paint.js")}";
import * as theme from "${join(dist, "themes", name, "index.js")}";
paint(Object.values(theme));`;
  const { output } = await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === "entry" ? "\0entry" : undefined),
        load: (id) => (id === "\0entry" ? code : undefined),
      },
    ],
    build: { write: false, rollupOptions: { input: "entry" }, modulePreload: false },
  });
  // The file may be copied somewhere on its own, so the notices go with it.
  const notices = readFileSync(join(root, "THIRD_PARTY_NOTICES.md"), "utf8");
  writeFileSync(join(dist, "themes", `${name}.js`), `/*!\n${notices}*/\n${output[0].code}`);
}

for (const { file, fonts, rules } of themes) {
  if (file === plain.file) continue;
  writeFileSync(join(dist, "themes", `${file.name}.css`), themeCss(file, rules, fonts));
  const folder = join(src, "themes", file.name);
  if (existsSync(join(folder, "assets")))
    cpSync(join(folder, "assets"), join(dist, "themes", file.name), { recursive: true });
  if (existsSync(join(folder, "painters.ts"))) await standalone(file.name);
  // A theme with pictures has a script that draws them in its colours. It is not in the package.
  if (!existsSync(join(folder, "pictures.mjs"))) continue;
  const { pictures } = await import(pathToFileURL(join(folder, "pictures.mjs")).href);
  for (const [name, content] of Object.entries(pictures(file)))
    writeFileSync(join(dist, "themes", file.name, `${name}.svg`), content);
}
// A diagram is measured in this font, whatever the theme. Only who imports this file loads it.
const { fonts } = themes.find(({ file }) => file.name === "sketch");
writeFileSync(
  join(dist, "drawings", DIAGRAM),
  `${LAYERS}
${fonts.replace("./sketch/", "../themes/sketch/").trim()}
@layer gl.elements {
${read("drawings", DIAGRAM).trim()}
}
`,
);
writeFileSync(join(dist, "theme.schema.json"), `${JSON.stringify(themeSchema, null, 2)}\n`);
