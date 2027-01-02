// Elements never know a theme. This test reads every import in src/ and fails when one points the
// wrong way.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const src = fileURLToPath(new URL("../../src", import.meta.url));

/** Which folders of src/ and which packages a folder may import. */
const ALLOWED: Record<string, { folders: string[]; packages: string[] }> = {
  contract: { folders: [], packages: [] },
  ports: { folders: [], packages: [] },
  patterns: { folders: ["contract"], packages: [] },
  elements: { folders: ["contract", "paint", "ports"], packages: ["react"] },
  combobox: { folders: ["elements", "shadcn"], packages: ["react"] },
  data: { folders: ["elements"], packages: ["react"] },
  drawings: {
    folders: ["contract", "elements"],
    packages: ["react", "@grethel-labs/excaliplant"],
  },
  panel: { folders: ["drawings", "elements"], packages: ["react"] },
  shadcn: { folders: [], packages: ["react", "@base-ui/react"] },
  paint: { folders: ["contract"], packages: [] },
  "themes/plain": { folders: ["contract"], packages: [] },
  "themes/knot": { folders: ["contract"], packages: [] },
  "themes/sketch": { folders: ["contract"], packages: ["roughjs"] },
};

const IMPORT = /(?:\bfrom|\bimport\s*\(?|@import)\s*["']([^"']+)["']|\burl\(\s*["']?([^"')\s]+)/g;

const folderOf = (path: string) => {
  const [first, second] = path.split("/");
  return first === "themes" ? `themes/${second}` : first!;
};

export function wrongImports(path: string, code: string): string[] {
  const own = folderOf(path);
  const rule = ALLOWED[own];
  if (!rule) return [`${path}: folder ${own} has no rule`];
  const bare = code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  return [...bare.matchAll(IMPORT)].flatMap(([, quoted, url]) => {
    const target = (quoted ?? url)!;
    const inside = target.startsWith(".");
    const name = inside
      ? folderOf(relative(src, join(src, dirname(path), target)))
      : target
          .split("/")
          .slice(0, target.startsWith("@") ? 2 : 1)
          .join("/");
    const fine = inside
      ? name === own || rule.folders.includes(name)
      : rule.packages.includes(name);
    return fine ? [] : [`${path} imports ${target}`];
  });
}

test("no import points the wrong way", () => {
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((path) =>
    /\.(tsx?|mjs|css)$/.test(path),
  );
  expect(files.length).toBeGreaterThan(8);
  expect(
    files.flatMap((path) => wrongImports(path, readFileSync(join(src, path), "utf8"))),
  ).toEqual([]);
});

test("the test notices a wrong import", () => {
  const wrong = (path: string, code: string) => wrongImports(path, code).length;
  expect(wrong("elements/a.ts", 'import { x } from "../themes/sketch/pen.ts";')).toBe(1);
  expect(wrong("elements/controls/a.ts", 'import "../../themes/plain/theme.css";')).toBe(1);
  expect(wrong("elements/a.ts", 'const pen = await import("roughjs");')).toBe(1);
  expect(wrong("elements/a.css", "a { background: url(../themes/knot/band.svg) }")).toBe(1);
  expect(wrong("elements/a.css", "a { src: url(https://example.com/font.woff2) }")).toBe(1);
  expect(wrong("themes/knot/a.ts", 'export * from "../sketch/pen.ts";')).toBe(1);
  expect(wrong("contract/a.ts", 'import type { X } from "../elements/index.ts";')).toBe(1);
  expect(wrong("elements/a.ts", 'import type { X } from "../contract/theme.ts";')).toBe(0);
  expect(wrong("themes/sketch/a.ts", 'import rough from "roughjs/bin/generator";')).toBe(0);
});

test("an app without an assistant gets nothing of one", () => {
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((path) =>
    /\.tsx?$/.test(path),
  );
  const code = (path: string) => readFileSync(join(src, path), "utf8");
  // Only its own entry in package.json leads there, and only there are words about it.
  expect(files.filter((path) => /["'].*\/assistant\.ts["']/.test(code(path)))).toEqual([]);
  const texts = (path: string) =>
    code(path)
      .replace(/^\s*(\/\/|\*|\/\*).*$/gm, "")
      .match(/"[^"\n]*\bassistant\b[^"\n]* [^"\n]*"/gi) ?? [];
  expect(files.flatMap(texts)).toEqual([]);
});
