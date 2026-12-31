import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The gallery shows the built package, under the strictest policy a consumer may have.
const headers = {
  "Content-Security-Policy": "default-src 'self'; base-uri 'none'; form-action 'none'",
};

export default defineConfig({
  root: fileURLToPath(new URL("gallery", import.meta.url)),
  base: "./",
  build: {
    outDir: fileURLToPath(new URL("gallery-dist", import.meta.url)),
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
  preview: { port: 8771, strictPort: true, headers },
});
