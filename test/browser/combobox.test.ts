// A long choice with a search, on Base UI: under `default-src 'self'`, with the same contract as Choice.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type * as Assistant from "@grethel-labs/design/assistant";
import { openApp } from "../app.ts";

declare global {
  var sent: string | null;
}
const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openApp(page, "fixtures/combobox.tsx");
  await page.evaluate(() => window.page!.ready());
});
// Also what the Content Security Policy refuses.
test.afterEach(() => expect(problems.filter((one) => !one.includes("favicon"))).toEqual([]));

const field = (page: Page, name = "Server") => page.getByRole("combobox", { name, exact: true });
const value = (page: Page) => page.evaluate(() => window.page!.find("server")!.value);

test("found by typing, chosen with Enter; the form gets the value", async ({ page }) => {
  const server = field(page);
  await expect(server).toHaveValue("Server 1");
  await expect(server).toHaveAccessibleDescription("Where it runs.");
  await server.click();
  await server.fill("299");
  await expect(page.getByRole("option")).toHaveText(["Server 299"]);
  await page.keyboard.press("Enter");
  await expect(server).toHaveValue("Server 299");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  expect(await value(page)).toBe("Server 299");
  expect(await page.evaluate(() => sent)).toBeNull(); // Enter chose, it did not send
  await page.getByRole("button", { name: "Send" }).click();
  expect(await page.evaluate(() => sent)).toBe("s299");
});

test("a search that ends without a choice leaves the old one", async ({ page }) => {
  const server = field(page);
  await server.click();
  await server.fill("");
  expect(await value(page)).toBe("Server 1");
  await server.fill("nobody");
  await expect(page.getByText("Nothing is called that.")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(server).toHaveValue("Server 1");
  await server.focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(server).toHaveValue("Server 1");
  expect(await value(page)).toBe("Server 1");
});

test("the button shows all; what is off says why and is not chosen", async ({ page }) => {
  await page.locator('[data-el="server"]').getByRole("button", { name: "Show all" }).click();
  await expect(page.getByRole("listbox", { name: "Server" })).toBeVisible();
  await expect(page.getByRole("option")).toHaveCount(300);
  await expect(page.getByRole("option", { selected: true })).toHaveText("Server 1");
  const off = page.getByRole("option", { name: "Server 2 It is off.", exact: true });
  await expect(off).toHaveAttribute("aria-disabled", "true");
  await off.click({ force: true });
  expect(await value(page)).toBe("Server 1");
  await page.getByRole("option", { name: "Server 7 Keeps the photos" }).click();
  await expect(field(page)).toHaveValue("Server 7");
});

test("it says about itself what a choice says", async ({ page }) => {
  const entry = (id: string) =>
    page.evaluate((id) => {
      const { kind, value, state, marks } = window.page!.find(id)!;
      return { kind, value, state, marks };
    }, id);
  expect(await entry("server")).toEqual({ kind: "choice", value: "Server 1", marks: [] });
  expect(await entry("none")).toMatchObject({ state: "empty", marks: ["missing"] });
  expect(await entry("fixed")).toMatchObject({ state: "off" });
  await expect(field(page, "Fixed")).toBeDisabled();
  await expect(field(page, "Fixed")).toHaveAccessibleDescription("It is set once.");
  await expect(field(page, "Backup server")).toHaveAttribute("placeholder", "Choose one");

  const invoke = (id: string, input: unknown) =>
    page.evaluate(
      async ([id, input]) => {
        const result = await window.page!.invoke(id as string, "select", input);
        return result.ok ? "done" : result.reason;
      },
      [id, input],
    );
  expect(await invoke("server", "s5")).toBe("done");
  await expect(field(page)).toHaveValue("Server 5");
  expect(await invoke("server", "s2")).toContain("not what the action takes");
  expect(await invoke("server", "Server 6")).toContain("not what the action takes");
  expect(await invoke("fixed", "s5")).toBe("It is set once.");
  const told = await page.evaluate(() => {
    const { pageData } = window as unknown as typeof Assistant;
    return JSON.stringify(pageData(window.page as never));
  });
  expect(told).toContain('{"value":"s7","name":"Server 7"}');
});

test("in a dialog the list opens in it, and Escape closes the list first", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "Open" }).click();
  const dialog = page.getByRole("dialog", { name: "Sheet" });
  const move = dialog.getByRole("combobox", { name: "Move to" });
  await move.click();
  const list = dialog.getByRole("listbox");
  await expect(list).toBeVisible();
  const at = (await list.boundingBox())!;
  expect(at.x).toBeGreaterThanOrEqual(0);
  expect(at.x + at.width).toBeLessThanOrEqual(320);
  expect(at.y + at.height).toBeLessThanOrEqual(640);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await move.fill("42");
  await dialog.getByRole("option", { name: "Server 42", exact: true }).click();
  await expect(move).toHaveValue("Server 42");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("leaving the field closes the list, and nothing stays hidden", async ({ page }) => {
  // It is the first control of the page: before it there is nothing to go to.
  await field(page).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  for (const key of ["Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(page.locator("[data-base-ui-inert]")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.activeElement!.closest("[aria-hidden=true]") === null),
    ).toBe(true);
    await field(page).click();
    await expect(page.getByRole("listbox")).toBeVisible();
  }
});

test("a page from a server is taken over as it is", async ({ page }) => {
  await openApp(page, "fixtures/hydrated.tsx");
  const server = field(page);
  await expect(server).toHaveValue("The garden");
  await server.click();
  await expect(page.getByRole("option")).toHaveText(["The attic", "The garden"]);
  await expect(page.locator("input:visible")).toHaveCount(1); // what Base UI hides is hidden
});

for (const colorScheme of ["light", "dark"] as const)
  test(`axe finds nothing in the open list, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const check = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        // Base UI hides the page from screen readers while the list is open. Nobody gets there with the
        // keyboard: the test above shows that leaving the field closes the list.
        .disableRules(["aria-hidden-focus"])
        .analyze();
      return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
    };
    await field(page).click();
    await expect(page.getByRole("option").first()).toBeVisible();
    for (const option of (await page.getByRole("option").all()).slice(0, 3))
      expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await check()).toEqual([]);
    await field(page).fill("nobody");
    await expect(page.getByText("Nothing is called that.")).toBeVisible();
    expect(await check()).toEqual([]);
  });
