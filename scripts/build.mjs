// Builds dist/: modules and types with tsc, then the style sheets and the schema from the sources.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
const plain = themes.find(({ file }) => file.name === "plain");

/** An area with a theme, and an area inside it that only chooses light or dark. */
const AREA = ":is([data-gl-theme], [data-gl-theme] [data-gl-scheme])";

const elements = readdirSync(join(src, "elements"), { recursive: true })
  .filter((path) => path.endsWith(".css"))
  .sort()
  .map((path) => read("elements", path).trim())
  .join("\n\n");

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

for (const { file, fonts, rules } of themes) {
  if (file === plain.file) continue;
  writeFileSync(join(dist, "themes", `${file.name}.css`), themeCss(file, rules, fonts));
  const folder = join(src, "themes", file.name);
  if (existsSync(join(folder, "assets")))
    cpSync(join(folder, "assets"), join(dist, "themes", file.name), { recursive: true });
  // A theme with pictures has a script that draws them in its colours. It is not in the package.
  if (!existsSync(join(folder, "pictures.mjs"))) continue;
  const { pictures } = await import(pathToFileURL(join(folder, "pictures.mjs")).href);
  for (const [name, content] of Object.entries(pictures(file)))
    writeFileSync(join(dist, "themes", file.name, `${name}.svg`), content);
}
writeFileSync(join(dist, "theme.schema.json"), `${JSON.stringify(themeSchema, null, 2)}\n`);
