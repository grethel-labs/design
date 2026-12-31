// A project gets the theme it imports and nothing of the others.
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { build, type Rollup } from "vite";

async function bundle(theme: string) {
  const { output } = (await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: fileURLToPath(new URL(`../fixtures/only/${theme}.js`, import.meta.url)),
      },
    },
  })) as Rollup.RollupOutput;
  const text = output.map((file) => (file.type === "chunk" ? file.code : String(file.source)));
  return { names: output.map(({ fileName }) => fileName).join(" "), text: text.join("\n") };
}

const PEN = /hachure|roughness/i;
const HAND = /excalifont/i;
const KNOT = /triquetra|labyrinth/i;

test("only knot: no pen and no handwriting", async () => {
  const { names, text } = await bundle("knot");
  expect(names).toMatch(KNOT);
  expect(text).toMatch(KNOT);
  for (const other of [PEN, HAND]) expect(names + text).not.toMatch(other);
});

test("only sketch: no knotwork", async () => {
  const { names, text } = await bundle("sketch");
  expect(names).toMatch(HAND);
  expect(text).toMatch(PEN);
  expect(names + text).not.toMatch(KNOT);
});
