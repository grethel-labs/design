// Ways to somewhere else: links, navigation and tabs. And what is copied or chosen from the device.
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

declare global {
  var told: string[];
}
const start = async (page: Page) => {
  await openApp(page, "fixtures/ways.tsx");
  await page.evaluate(() => window.page!.ready());
};
const invoke = (page: Page, id: string, name = "open") =>
  page.evaluate(
    async ([id, name]) => {
      const result = await window.page!.invoke(id!, name!);
      return result.ok ? "done" : result.reason;
    },
    [id, name],
  );
const at = (page: Page) => page.locator("#at");

test("a link goes to a page of the app, for a person and for code", async ({ page }) => {
  await start(page);
  const link = page.getByRole("link", { name: "Disks" });
  await expect(link).toHaveAttribute("href", "#/disks");
  await link.click();
  await expect(at(page)).toHaveText("/disks");
  expect(await page.evaluate(() => told)).toEqual(["closed"]);
  expect(await invoke(page, "nav/jobs")).toBe("done");
  await expect(at(page)).toHaveText("/jobs");
  const jobs = page.getByRole("link", { name: /^Jobs and log ?, 3 jobs wait for you$/ });
  await expect(jobs).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => window.page!.find("nav/jobs")!.value)).toBe(
    "3 jobs wait for you",
  );
  await page.goBack();
  await expect(at(page)).toHaveText("/disks");
});

test("an app with real paths goes there without loading itself again", async ({ page }) => {
  await start(page);
  await page.goto("/app/?paths");
  await page.addScriptTag({ url: "/app/app.js", type: "module" });
  await page.evaluate(() => window.page!.ready());
  await expect(page.getByRole("link", { name: "Disks" })).toHaveAttribute("href", "/disks");
  await page.getByRole("link", { name: "Disks" }).click();
  await expect(at(page)).toHaveText("/disks");
  expect(await page.evaluate(() => told)).toEqual(["closed"]);
  await page.getByRole("link", { name: "Log", exact: true }).click();
  await expect(at(page)).toHaveText("/log");
});

test("another tab of the browser is up to the browser", async ({ page, context }) => {
  await start(page);
  const link = page.getByRole("link", { name: "Disks" });
  const opened = context.waitForEvent("page");
  await link.click({ modifiers: ["ControlOrMeta"] });
  await (await opened).close();
  await expect(at(page)).toHaveText("");
  expect(await page.evaluate(() => told)).toEqual([]);
});

test("a link to the outside opens beside the app, and code is no address", async ({ page }) => {
  await start(page);
  const help = page.getByRole("link", { name: "Help" });
  await expect(help).toHaveAttribute("target", "_blank");
  await expect(help).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.locator('[data-el="code"]')).not.toHaveAttribute("href");
  expect(await invoke(page, "code")).toBe("This is not an address to open.");
  await page.locator('[data-el="code"]').click();
  expect(await page.evaluate(() => told)).toEqual([]);
});

test("a path that a browser reads as another server leads nowhere", async ({ page }) => {
  await start(page);
  await page.goto("/app/?paths");
  await page.addScriptTag({ url: "/app/app.js", type: "module" });
  await page.evaluate(() => window.page!.ready());
  for (const id of ["far/0", "far/1", "far/2", "far/3", "far/4"]) {
    const link = page.locator(`[data-el="${id}"]`);
    await expect(link).not.toHaveAttribute("href");
    await link.click();
    expect(await invoke(page, id)).toBe("This is not an address to open.");
  }
  await expect(page).toHaveURL(/\/app\/\?paths$/);
  expect(await page.evaluate(() => told)).toEqual([]);
});

test("tabs with paths are links", async ({ page }) => {
  await start(page);
  const pages = page.getByRole("navigation", { name: "Pages" });
  await pages.getByRole("link", { name: "Log" }).click();
  await expect(at(page)).toHaveText("/log");
  await expect(pages.getByRole("link", { name: "Log" })).toHaveAttribute("aria-current", "page");
  expect(await invoke(page, "pages/jobs")).toBe("done");
  await expect(at(page)).toHaveText("/jobs");
});

test("tabs in place: one stop for the keyboard, arrows go on, also from right to left", async ({
  page,
}) => {
  await start(page);
  const tab = (name: string) =>
    page.getByRole("tablist", { name: "Sides" }).getByRole("tab", { name });
  await tab("Side one").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab("Side two")).toBeFocused();
  await expect(tab("Side two")).toHaveAttribute("aria-selected", "true");
  await expect(tab("Side one")).toHaveAttribute("tabindex", "-1");
  await page.keyboard.press("End");
  await expect(tab("Side six")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(tab("Side one")).toBeFocused();
  await page.evaluate(() => (document.documentElement.dir = "rtl"));
  await page.keyboard.press("ArrowLeft");
  await expect(tab("Side two")).toBeFocused();
  expect(await invoke(page, "sides/five")).toBe("done");
  await expect(tab("Side five")).toHaveAttribute("aria-selected", "true");
  expect(await page.evaluate(() => window.page!.find("sides/five")!.value)).toBe("chosen");
});

test("on a phone the open tab is in sight, and the page does not move", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await start(page);
  const row = page.getByRole("tablist", { name: "Sides" });
  await invoke(page, "sides/six");
  await expect(row.getByRole("tab", { name: "Side six" })).toBeInViewport({ ratio: 0.9 });
  await invoke(page, "sides/one");
  await expect(row.getByRole("tab", { name: "Side one" })).toBeInViewport({ ratio: 0.9 });
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("many tabs on a phone are one button, and Escape closes the list first", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await start(page);
  await page.getByRole("button", { name: "Open" }).click();
  const dialog = page.getByRole("dialog");
  const summary = dialog.locator("summary");
  await expect(summary).toHaveText("Many: Side one");
  await summary.click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(dialog.getByRole("tab", { name: "Side two" })).toBeFocused();
  await expect(summary).toHaveText("Many: Side one"); // moving does not choose
  await page.keyboard.press("Enter");
  await expect(summary).toHaveText("Many: Side two");
  await expect(summary).toBeFocused();
  await summary.click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("tab", { name: "Side two" })).toBeHidden();
  await expect(dialog).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 700 });
  await expect(dialog.getByRole("tablist", { name: "Many" }).getByRole("tab")).toHaveCount(6);
});

test("a value is copied, or selected where the browser does not allow it", async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const clipboard = { writeText: async (text: string) => void told.push(text) };
    Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
  });
  const box = page.getByRole("group", { name: "Command" });
  await box.getByRole("button", { name: "Copy" }).click();
  await expect(box.getByRole("button", { name: "Copied" })).toBeVisible();
  await page.getByRole("button", { name: "Another" }).click();
  await expect(box.getByRole("button", { name: "Copy" })).toBeVisible();
  expect(await page.evaluate(() => told)).toEqual(["disks check"]);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
  );
  await box.getByRole("button", { name: "Copy" }).click();
  await expect.poll(() => page.evaluate(() => String(getSelection()))).toBe("disks erase");
  await expect(box.getByRole("button", { name: "Copy" })).toBeVisible();
});

test("a file is chosen by a person only", async ({ page }) => {
  await start(page);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import" }).click();
  const file = { name: "disks.json", mimeType: "application/json", buffer: Buffer.from("{}") };
  await (await chooser).setFiles(file);
  await expect.poll(() => page.evaluate(() => told)).toEqual(["disks.json"]);
  expect(await invoke(page, "file", "choose-file")).not.toBe("done");
  expect(await invoke(page, "locked", "choose-file")).not.toBe("done");
  await page.getByRole("button", { name: "Restore" }).click({ force: true });
  await expect(page.locator(".gl-tip")).toHaveText("Unlock first.");
});
