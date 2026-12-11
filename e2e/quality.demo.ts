import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const demo = "?seed=sakura&count=6";
const embed = "embed.html?seed=guide&count=3&era=showa&theme=light";

test.use({ colorScheme: "light", reducedMotion: "reduce", locale: "en-US", timezoneId: "Asia/Tokyo" });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-07T12:00:00+09:00"));
  await page.route((url) => url.hostname !== "127.0.0.1", (route) => route.abort());
});

test("the generator and embed match their screenshots", async ({ page }) => {
  test.skip(process.platform !== "linux" || process.arch !== "x64", "The visual baselines use the Linux x64 Playwright image.");
  await page.goto(demo);
  await expect(page.getByTestId("card")).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("generator.png");

  await page.goto(embed);
  await expect(page.getByTestId("card")).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("#embed")).toHaveScreenshot("embed.png");
});

for (const [name, path] of [
  ["English demo", demo],
  ["Japanese demo", `ja/${demo}`],
  ["embed", embed],
  ["English docs", "docs/"],
  ["Japanese docs", "docs/ja/"],
] as const) {
  test(`${name} passes axe accessibility rules`, async ({ page }, testInfo) => {
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    if (path === embed || path.endsWith(demo)) await expect(page.getByTestId("card").first()).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    if (violations.length > 0) {
      await testInfo.attach("axe violations", { body: JSON.stringify(violations, null, 2), contentType: "application/json" });
    }
    // KAZOKU-UI-180 owns this foreground/background pair in the shared light palette.
    const findings = violations.flatMap(({ id, nodes }) =>
      nodes.filter((node) => !(
        id === "color-contrast" &&
        node.any.some(({ data }) => data?.fgColor === "#6b6f68" && data?.bgColor === "#f4efe4")
      )).map(({ target, failureSummary }) => ({ id, target, failureSummary })),
    );
    expect(findings).toEqual([]);
  });
}
