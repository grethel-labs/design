// Controls: what they say about themselves, what code may do with them, and why one is off.
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

declare global {
  var pressed: string[];
}

test.beforeEach(async ({ page }) => {
  await openApp(page, "fixtures/controls.tsx");
  await page.evaluate(() => window.page!.ready());
});
const invoke = (page: Page, id: string, name: string, input?: unknown) =>
  page.evaluate(
    async ([id, name, input]) => {
      const result = await window.page!.invoke(id as string, name as string, input);
      return result.ok ? "done" : result.reason;
    },
    [id, name, input],
  );
const tip = (page: Page) => page.locator(".gl-tip");

test("every control is in the index, and a secret only without its value", async ({ page }) => {
  await page.getByLabel("Token").fill("hunter2");
  const index = await page.evaluate(() =>
    window
      .page!.index()
      .slice(1)
      .map(({ id, kind, value, state }) => [id, kind, value ?? "", state ?? ""].join(" | ")),
  );
  expect(index).toEqual([
    "name | field |  | empty",
    "token | secret |  | ",
    "size | field | 5 | ",
    "region | field | Europe | off",
    "menu | choice | Daily | ",
    "chips | choice | Daily | ",
    "list | choice | Daily | ",
    "on | switch | false | ",
    "locked | switch | true | off",
    "save | button |  | off",
    "open | button |  | ",
    "look | button |  | ",
    "stop | button |  | off",
  ]);
});

test("code fills in what fits, and nothing else", async ({ page }) => {
  expect(await invoke(page, "name", "set", "Photos")).toBe("done");
  await expect(page.getByLabel("Name")).toHaveValue("Photos");
  expect(await invoke(page, "size", "set", "many")).toContain("This is not what the action takes.");
  expect(await invoke(page, "size", "set", 7)).toBe("done");
  expect(await invoke(page, "token", "type-secret", "x")).toContain("Only you can");
  expect(await invoke(page, "region", "set", "Asia")).toBe("It is set once.");
  expect(await invoke(page, "menu", "select", "live")).toContain("not what the action takes");
  expect(await invoke(page, "menu", "select", "weekly")).toBe("done");
  await expect(page.getByRole("button", { name: "Weekly" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("radio", { name: "Weekly" })).toBeChecked();
  expect(await invoke(page, "on", "set", true)).toBe("done");
  await expect(page.getByLabel("On", { exact: true })).toBeChecked();
  expect(await invoke(page, "locked", "set", false)).toBe("It stays on.");
  expect(await invoke(page, "save", "press")).toBe("Enter a name first.");
  expect(await page.evaluate(() => pressed)).toEqual([]);
});

test("a form marks its own controls as long as it is true", async ({ page }) => {
  const box = page.locator('[data-el="name"]');
  await expect(box).toHaveAttribute("data-mark", "missing");
  await page.getByLabel("Name").fill("Photos");
  await expect(box).toHaveAttribute("data-mark", "edited");
  await page.getByLabel("Size").fill("12");
  await expect(page.locator('[data-el="size"]')).toHaveAttribute("data-mark", "problem");
  await expect(page.getByLabel("Size")).toHaveAccessibleDescription(/At most 9\./);
  await page.getByLabel("Size").fill("8");
  await expect(page.locator('[data-el="size"]')).not.toHaveAttribute("data-mark");
});

test("why a button is off: by finger, keyboard and screen reader", async ({ page }) => {
  const save = page.getByRole("button", { name: "Save" });
  await expect(save).toHaveAccessibleDescription("Enter a name first.");
  await save.click({ force: true });
  await expect(tip(page)).toHaveText("Enter a name first.");
  await expect(tip(page)).toHaveAttribute("role", "status");
  await page.keyboard.press("Escape");
  await expect(tip(page)).toHaveCount(0);

  // Reached with the keyboard it says so at once, and Enter sends no form.
  await page.getByLabel("Locked").focus();
  await page.keyboard.press("Tab");
  await expect(save).toBeFocused();
  await expect(tip(page)).toHaveText("Enter a name first.");
  await page.keyboard.press("Enter");
  await expect(tip(page)).toHaveText("Enter a name first.");
  await page.keyboard.press("Tab");
  await expect(tip(page)).toHaveCount(0);
  expect(await page.evaluate(() => pressed)).toEqual([]);
});

test("why anything else is off can be seen or reached as well", async ({ page }) => {
  await expect(page.getByText("It is set once.")).toBeVisible();
  await expect(page.getByLabel("Region")).toHaveAccessibleDescription("It is set once.");
  const locked = page.getByLabel("Locked");
  await locked.focus();
  await page.keyboard.press("Space");
  await expect(locked).toBeChecked();
  await expect(tip(page)).toHaveText("It stays on.");
  await page.getByRole("button", { name: "Live" }).click({ force: true });
  await expect(tip(page)).toHaveText("The disk is too slow.");
  await expect(page.locator(".gl-choices").getByText("The disk is too slow.")).toBeVisible();
  await expect(page.getByRole("option", { name: "Live" })).toHaveText(
    "Live (The disk is too slow.)",
  );
  expect(await page.evaluate(() => pressed)).toEqual([]);
});

test("in a dialog the reason is read out, and Escape closes the reason first", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "Open" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Go" }).click({ force: true });
  const hint = dialog.locator(".gl-tip");
  await expect(hint).toHaveText("Not yet.");
  const at = await hint.boundingBox();
  expect(at!.x).toBeGreaterThanOrEqual(0);
  expect(at!.x + at!.width).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(hint).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the name of a sign: by mouse, by keyboard, and with a finger held on it", async ({
  page,
}) => {
  const look = page.getByRole("button", { name: "Look again" });
  await expect(look).not.toHaveAttribute("title"); // the browser would show it a second time
  await look.hover();
  await expect(tip(page)).toHaveText("Look again");
  await expect(tip(page)).toHaveAttribute("aria-hidden", "true"); // it is the name already
  // The mouse may go to the words, and they go when it leaves both.
  const words = (await tip(page).boundingBox())!;
  await page.mouse.move(words.x + 10, words.y + words.height / 2, { steps: 4 });
  await page.waitForTimeout(400);
  await expect(tip(page)).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tip(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Open" }).focus();
  await page.keyboard.press("Tab");
  await expect(look).toBeFocused();
  await expect(tip(page)).toHaveText("Look again");
  await page.keyboard.press("Escape");
  await expect(tip(page)).toHaveCount(0);

  // Off: what it is called and why, and no second hint for the mouse.
  await page.keyboard.press("Tab");
  await expect(tip(page)).toHaveText("Stop: It is not running.");
  expect(await page.evaluate(() => pressed)).toEqual([]);
});

test("a finger held on a sign reads it, a short one presses it", async ({ page }) => {
  const look = page.getByRole("button", { name: "Look again" });
  const finger = (type: string) =>
    look.dispatchEvent(type, { pointerType: "touch", bubbles: true, isPrimary: true });
  await finger("pointerdown");
  await expect(tip(page)).toHaveText("Look again");
  await finger("pointerup");
  await look.dispatchEvent("click");
  expect(await page.evaluate(() => pressed)).toEqual([]);
  await expect(tip(page)).toHaveCount(0, { timeout: 3000 });
  await finger("pointerdown");
  await finger("pointerup");
  await look.dispatchEvent("click");
  expect(await page.evaluate(() => pressed)).toEqual(["look"]);
  await page.waitForTimeout(600);
  await expect(tip(page)).toHaveCount(0);
});
