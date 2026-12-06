import { expect, test } from "@playwright/test";

test("a seed gives the same names, the choices change them, and the tabs work", async ({ page }) => {
  await page.goto("?seed=sakura&count=6");
  const cards = page.getByTestId("card");
  await expect(cards).toHaveCount(6);
  const first = await cards.first().textContent();
  await page.reload();
  await expect(cards.first()).toHaveText(first!);
  await page.locator("#seg-gender button[data-value=female]").click();
  await expect(cards.first()).toContainText(/female/);
  await page.locator("#seg-era button[data-value=taisho]").click();
  for (const text of await cards.allTextContents()) expect(Number(/born (\d{4})/.exec(text)![1])).toBeGreaterThanOrEqual(1912);
  await page.locator("#tabs button[data-tab=ways]").click();
  await page.getByTestId("ways").fill("Kiyoshi");
  await expect(page.getByTestId("ways-out")).toContainText("清");
  await page.locator("#tabs button[data-tab=convert]").click();
  await page.getByTestId("convert").fill("じゅんいち");
  await expect(page.locator("#convert-out")).toContainText("Jun'ichi");
  await page.locator("#tabs button[data-tab=hard]").click();
  await expect(page.getByTestId("hard-out").locator("article").first()).toBeVisible();
});

test("the Japanese page says its words in Japanese", async ({ page }) => {
  await page.goto("ja/?seed=x");
  await expect(page.locator("#tabs button").first()).toHaveText("名前を作る");
  await expect(page.getByTestId("card").first()).toContainText("歳");
});
