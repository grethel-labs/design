// The parts of a page: what they say about themselves, and how they work.
import { expect, test } from "@playwright/test";
import { openApp } from "../app.ts";

test.beforeEach(async ({ page }) => {
  await openApp(page, "fixtures/parts.tsx");
  await expect(page.getByRole("heading", { name: "Apps", exact: true })).toBeVisible();
});

test("every part with an id is in the index, with its value and state", async ({ page }) => {
  const index = await page.evaluate(() =>
    window
      .page!.index()
      .map(({ id, kind, name, value, state }) =>
        [id, kind, name, value, state]
          .filter((part) => part !== undefined && part !== null)
          .join(" | "),
      ),
  );
  expect(index).toEqual([
    "page | page | App",
    "apps | section | Apps",
    "table | list | All apps",
    "table/photos | row | Photos",
    "table/music | row | Music | off",
    "table/notes | row | Notes",
    "groups | list | Apps by state",
    "groups/photos | row | Photos",
    "groups/music | row | Music | off",
    "groups/notes | row | Notes",
    "none | list | Backups | empty",
    "about | section | About",
    "version | fact | Version | 1.4.2",
    "disk | fact | Disk | 95 % | problem",
    "tape | fact | Tape | empty",
    "sentence | text | Sentence | It runs.",
    "note | text | Notice | Restart it soon.",
    "jobs | link | Jobs | 0",
  ]);
});

test("rows of a closed group are in the index, and drawn once it opens", async ({ page }) => {
  const row = page.locator('[data-el="groups/music"]');
  await expect(row).toBeHidden();
  expect(await page.evaluate(() => window.page!.spec("groups/music")?.name)).toBe("Music");
  await page.getByText("Stopped (1)").click();
  await expect(row).toBeVisible();
  await expect(page.getByRole("list", { name: "Apps: Stopped" })).toBeVisible();
  // A person's choice stays when the page is drawn again.
  await page.getByRole("link", { name: /Jobs/ }).click();
  await expect(row).toBeVisible();
});

test("a number that leads to more opens by mouse, keyboard and code", async ({ page }) => {
  const jobs = page.getByRole("link", { name: /Jobs/ });
  await jobs.click();
  await jobs.press("Enter");
  expect(await page.evaluate(() => window.page!.invoke("jobs", "open"))).toMatchObject({
    ok: true,
  });
  await expect(jobs).toContainText("3");
});

test("the page is ready once nothing loads any more", async ({ page }) => {
  const ready = page.evaluate(() => window.page!.ready().then(() => "ready"));
  const early = page.waitForTimeout(300).then(() => "still loading");
  expect(await Promise.race([ready, early])).toBe("still loading");
  await page.getByRole("button", { name: "Loaded" }).click();
  expect(await ready).toBe("ready");
});

test("a table keeps its roles as cards", async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const table = page.getByRole("table", { name: "All apps" });
    await expect(table.getByRole("columnheader", { name: "State" })).toHaveCount(1);
    await expect(table.getByRole("rowheader", { name: "Photos" })).toBeVisible();
    await expect(table.getByRole("cell", { name: "Stopped" })).toBeVisible();
  }
});

test("a note without a tone is a warning", async ({ page }) => {
  await expect(page.locator('[data-el="note"]')).toHaveClass(/gl-note-warn/);
});
