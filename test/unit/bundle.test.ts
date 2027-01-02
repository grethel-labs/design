// A project gets what it imports: one theme and nothing of the others, and Base UI only with the combobox.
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
      // A file that only exports keeps what it exports.
      rollupOptions: {
        preserveEntrySignatures: "strict",
        input: fileURLToPath(new URL(`../fixtures/only/${theme}.js`, import.meta.url)),
      },
    },
  })) as Rollup.RollupOutput;
  const text = output.map((file) => (file.type === "chunk" ? file.code : String(file.source)));
  const first = output.find((file) => file.type === "chunk" && file.isEntry) as Rollup.OutputChunk;
  return {
    first: first.code,
    names: output.map(({ fileName }) => fileName).join(" "),
    text: text.join("\n"),
  };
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

const BASE_UI = /base-?ui|floating-ui/i;

test("Base UI comes with the combobox, and with nothing else", async () => {
  const combobox = await bundle("combobox");
  expect(combobox.text).toMatch(BASE_UI);
  const elements = await bundle("elements");
  expect(elements.text).toContain("gl-button"); // all of it is there
  expect(elements.text).not.toMatch(BASE_UI);
});

const EXCALIPLANT = /plantuml/i;

test("excaliplant comes with the diagram, in a file of its own, and with nothing else", async () => {
  const diagram = await bundle("diagram");
  expect(diagram.text).toMatch(EXCALIPLANT);
  // Loaded with the first diagram, not with the page.
  expect(diagram.first).toContain("gl-diagram");
  expect(diagram.first).not.toMatch(EXCALIPLANT);
  for (const other of ["drawings", "elements", "sketch"])
    expect((await bundle(other)).text, other).not.toMatch(EXCALIPLANT);
  expect((await bundle("drawings")).text).not.toMatch(HAND);
});

test("panels come alone, and an app without them loads nothing of them", async () => {
  const PANEL = /panel-ask/;
  const panel = (await bundle("panel")).text;
  expect(panel).toMatch(PANEL);
  for (const other of [BASE_UI, EXCALIPLANT, PEN, HAND]) expect(panel).not.toMatch(other);
  for (const other of ["elements", "drawings"])
    expect((await bundle(other)).text, other).not.toMatch(PANEL);
});

test("forms for data come alone, and an app without them loads nothing of them", async () => {
  const DATA = /gl-measure-bar/;
  const script = async (name: string) => (await bundle(name)).first;
  const data = await script("data");
  expect(data).toMatch(DATA);
  for (const other of [BASE_UI, EXCALIPLANT, PEN, HAND]) expect(data).not.toMatch(other);
  for (const other of ["elements", "drawings"])
    expect(await script(other), other).not.toMatch(DATA);
});
