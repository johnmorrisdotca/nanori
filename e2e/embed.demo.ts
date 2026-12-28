import { expect, test } from "@playwright/test";

test("the embed page draws what its address says, with no header", async ({ page }) => {
  await page.goto("embed.html?count=3&era=showa&gender=female&seed=guide");
  await expect(page.getByTestId("card")).toHaveCount(3);
  await expect(page.locator("kazoku-page-header")).toHaveCount(0);
  await expect(page.locator("kazoku-page-credits")).toHaveCount(1);
  const first = await page.getByTestId("card").first().textContent();
  await page.goto("embed.html?count=3&era=showa&gender=female&seed=guide");
  await expect(page.getByTestId("card").first()).toHaveText(first!);
  await page.goto("embed.html?kind=family&count=4&seed=guide&lang=ja");
  await expect(page.getByTestId("card")).toHaveCount(4);
});

test("Put it in your page writes code for each way and shows the embed page", async ({ page }) => {
  await page.goto("?tab=embed");
  const panel = page.getByTestId("embed-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator("iframe")).toBeVisible();
  await page.locator("#embed-era button[data-value=showa]").click();
  await page.locator("#embed-count button[data-value='3']").click();
  const code = async () => panel.evaluate((node) => (node as unknown as { code: string }).code);
  expect(await code()).toContain("cdn.jsdelivr.net");
  expect(await code()).toContain('era: "showa"');
  expect(await code()).toContain("count: 3");
  await panel.evaluate((node) => ((node as unknown as { kind: string }).kind = "react"));
  expect(await code()).toContain("export function Names");
  await panel.evaluate((node) => ((node as unknown as { kind: string }).kind = "iframe"));
  expect(await code()).toContain("johnmorrisdotca.github.io/nanori/embed.html?count=3");
  await page.locator("#embed-kind button[data-value=family]").click();
  await expect(page.locator("#embed-era")).toBeHidden();
});

test("every page has the page frame", async ({ page }) => {
  for (const url of ["", "ja/"]) {
    await page.goto(url);
    await expect(page.locator("header h1")).toHaveCount(1);
    await expect(page.locator("footer.fam-foot")).toHaveCount(1);
    await expect(page.locator('footer a[href$="NOTICE.md"]')).toBeVisible();
  }
});
