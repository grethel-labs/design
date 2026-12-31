// Our elements say about a page what those of OpsTend say, step by step.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { openApp } from "../app.ts";

for (const [what, app, record] of [
  ["the page says", "ours.tsx", "opstend-47facd7d.json"],
  ["an assistant can do and learn", "ours-actions.tsx", "opstend-actions-47facd7d.json"],
] as const)
  test(`${what} the same as in OpsTend at 47facd7d`, async ({ page }) => {
    const file = new URL(`../parity/${record}`, import.meta.url);
    const recorded = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openApp(page, `parity/${app}`);
    const played = await page.evaluate(
      () => (window as unknown as { played: Promise<Record<string, unknown>> }).played,
    );
    expect(Object.keys(played)).toEqual(Object.keys(recorded));
    for (const [step, said] of Object.entries(recorded)) expect(played[step], step).toEqual(said);
  });
