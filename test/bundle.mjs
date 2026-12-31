// Bundles one file in memory, for tests that need a whole app.
import { build } from "vite";

/** @param {string} input @param {{ mode?: string, alias?: Record<string, string>, dedupe?: string[] }} [options] */
export async function bundled(input, { mode = "production", ...resolve } = {}) {
  const result = await build({
    configFile: false,
    mode,
    logLevel: "silent",
    resolve,
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    build: {
      write: false,
      minify: false,
      cssCodeSplit: false,
      assetsInlineLimit: 0,
      rollupOptions: { input, output: { codeSplitting: false } },
    },
  });
  const { output } = /** @type {import("vite").Rollup.RollupOutput} */ (result);
  const css = output.find(({ fileName }) => fileName.endsWith(".css"));
  return { code: output[0].code, css: css?.type === "asset" ? String(css.source) : "" };
}
