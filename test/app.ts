// Opens a fixture as an app of its own, under `default-src 'self'`.
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { bundled } from "./bundle.mjs";

export async function openApp(page: Page, file: string) {
  const { code, css } = await bundled(fileURLToPath(new URL(file, import.meta.url)));
  await page.route("**/app/**", (route) => {
    const { pathname } = new URL(route.request().url());
    const [contentType, body] = pathname.endsWith(".js")
      ? ["text/javascript", code]
      : pathname.endsWith(".css")
        ? ["text/css", css]
        : [
            "text/html",
            `<!doctype html><html lang="en"><link rel="stylesheet" href="/app/app.css"><body></body></html>`,
          ];
    return route.fulfill({
      contentType,
      body,
      headers: { "Content-Security-Policy": "default-src 'self'" },
    });
  });
  await page.goto("/app/");
  await page.addScriptTag({ url: "/app/app.js", type: "module" });
}
