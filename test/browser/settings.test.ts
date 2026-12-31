// Settings of every type, and what an assistant is told and may write.
import { expect, test, type Page } from "@playwright/test";
import type * as Assistant from "@grethel-labs/design/assistant";
import { openApp } from "../app.ts";

interface Kit {
  act: (
    page: unknown,
    ...rest: Parameters<typeof Assistant.act> extends [unknown, ...infer R] ? R : never
  ) => ReturnType<typeof Assistant.act>;
  pageData: (page: unknown, how?: { shareTyped?: boolean }) => Assistant.PageData;
}
type Values = Record<string, unknown>;

test.beforeEach(async ({ page }) => {
  await openApp(page, "fixtures/settings.tsx");
  await page.evaluate(() => window.page!.ready());
});
const values = (page: Page) =>
  page.evaluate(() => (window as unknown as { values: Values }).values);
const invoke = (page: Page, id: string, input?: unknown, name = "set") =>
  page.evaluate(
    async ([id, input, name]) => {
      const result = await window.page!.invoke(id as string, name as string, input);
      return result.ok ? "done" : result.reason;
    },
    [id, input, name],
  );
/** What an assistant writes is always text. */
const fill = (page: Page, target: string, value: string) =>
  page.evaluate(
    async ([target, value]) => {
      const { act } = window as unknown as Kit;
      const did = await act(
        window.page!,
        { kind: "fill", target: target!, value: value! },
        { name: "Bot" },
      );
      return did.did;
    },
    [target, value],
  );

test("every setting is in the index with its value, a secret without", async ({ page }) => {
  const index = await page.evaluate(() =>
    window
      .page!.index()
      .slice(1)
      .map(({ id, kind, value, state }) => [id, kind, value ?? "", state ?? ""].join(" | ")),
  );
  expect(index).toEqual([
    "host | setting | attic | ",
    "keep | setting | 14 | ",
    "at | setting | 02:00 | ",
    "on | setting | false | ",
    "plan | setting | Täglich | ",
    "plan-list | setting | Täglich | ",
    "ports | setting | 80 | ",
    "days | setting | Sunday | ",
    "key | secret |  | ",
    "key/changed | fact | 3 days ago | ",
    "key/change | button |  | ",
    "version | setting | 4.2 | off",
    "region | setting | Europe | off",
    "menu | choice | Täglich | ",
  ]);
});

test("each has a name, its help and its reason for a screen reader", async ({ page }) => {
  const host = page.getByRole("textbox", { name: "Host name" });
  await expect(host).toHaveAccessibleDescription("Others find it by this name.");
  await host.fill("");
  await expect(host).toHaveAccessibleDescription(/A name is needed\./);
  await expect(page.locator('[data-el="host"]')).toHaveAttribute("data-mark", "missing");
  await page.getByLabel("Keep").fill("100");
  await expect(page.getByLabel("Keep")).toHaveAccessibleDescription(/At most 99\./);
  await expect(page.getByLabel("Region")).toBeDisabled();
  await expect(page.getByText("It is set once.")).toBeVisible();
  await page.getByRole("checkbox", { name: /Running/ }).check();
  await page.getByRole("radiogroup", { name: "Backup, as a list" }).getByText("Wöch").click();
  await page.getByRole("group", { name: "Days" }).getByText("Saturday").click();
  await page.getByRole("group", { name: "Days" }).getByText("Monday").click({ force: true });
  expect(await values(page)).toMatchObject({ on: true, plan: "weekly", days: ["sat", "sun"] });
  await expect(page.locator(".gl-tip")).toHaveText("Not on workdays.");
});

test("a list is typed line by line, and empty lines are not entries", async ({ page }) => {
  const ports = page.getByLabel("Ports");
  await ports.focus();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.press("Enter");
  await expect(ports).toHaveValue("80\n");
  await page.keyboard.type("443");
  await expect(ports).toHaveValue("80\n443");
  expect(await values(page)).toMatchObject({ ports: ["80", "443"] });
  expect(await invoke(page, "ports", ["22", " "])).toBe("done");
  await expect(ports).toHaveValue("22");
});

test("a secret is typed by a person, and nobody else learns it", async ({ page }) => {
  await expect(page.getByRole("img", { name: "hidden" })).toBeVisible();
  await page.getByRole("button", { name: "Change" }).click();
  await page.getByLabel("Key", { exact: true }).fill("hunter2");
  await page.getByLabel("Host name").fill("hunter2");
  expect(await invoke(page, "key", "x", "type-secret")).toContain("Only you can");
  const all = await page.evaluate(() => {
    const { pageData } = window as unknown as Kit;
    return JSON.stringify([pageData(window.page!, { shareTyped: true }), window.page!.find("key")]);
  });
  expect(all).not.toContain("hunter2");
});

test("an assistant is told the value and the name of each choice", async ({ page }) => {
  const choices = await page.evaluate(() => {
    const { pageData } = window as unknown as Kit;
    const index = pageData(window.page!).index as {
      id: string;
      value?: string;
      actions: object[];
    }[];
    return Object.fromEntries(
      index
        .filter(({ id }) => ["plan", "menu", "days", "ports"].includes(id))
        .map(({ id, value, actions }) => [id, { value, ...actions[0] }]),
    );
  });
  // What is off is not offered.
  const plans = [
    { value: "daily", name: "Täglich" },
    { value: "weekly", name: "Wöchentlich" },
  ];
  expect(choices).toEqual({
    plan: { value: "Täglich", name: "set", effect: "draft", choices: plans },
    menu: { value: "Täglich", name: "select", effect: "draft", choices: plans },
    days: {
      value: "Sunday",
      name: "set",
      effect: "draft",
      several: true,
      choices: [
        { value: "sat", name: "Saturday" },
        { value: "sun", name: "Sunday" },
      ],
    },
    ports: { value: undefined, name: "set", effect: "draft" },
  });
  // It says the value; the name alone is refused, as for all code.
  expect(await fill(page, "plan", "Wöchentlich")).toBe("refused");
  expect(await fill(page, "plan", "weekly")).toBe("filled");
  expect(await fill(page, "days", "sat\nsun")).toBe("filled");
  expect(await fill(page, "days", '["mon"]')).toBe("refused");
  expect(await values(page)).toMatchObject({ plan: "weekly", days: ["sat", "sun"] });
});

test("an assistant writes numbers and yes as text, and code may not", async ({ page }) => {
  for (const [text, saved] of [
    ["7", "7"],
    ['"8"', "8"],
    [" 09 ", "9"],
  ] as const) {
    expect(await fill(page, "keep", text), text).toBe("filled");
    expect(await values(page)).toMatchObject({ keep: saved });
  }
  for (const text of ["", "many", "7 days", "0x10", "7,5"])
    expect(await fill(page, "keep", text), text).toBe("refused");
  expect(await fill(page, "on", '"true"')).toBe("filled");
  expect(await fill(page, "on", "maybe")).toBe("refused");
  expect(await fill(page, "host", "7")).toBe("filled");
  expect(await values(page)).toMatchObject({ keep: "9", on: true, host: "7" });

  expect(await invoke(page, "keep", "7")).toContain("not what the action takes");
  expect(await invoke(page, "on", "true")).toContain("not what the action takes");
  expect(await invoke(page, "keep", 7)).toBe("done");
});
