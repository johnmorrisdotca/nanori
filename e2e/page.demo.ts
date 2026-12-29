import { readFileSync } from "node:fs";
import { expect, test, type Download } from "@playwright/test";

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
  await page.locator("#tab-browse").click();
  await page.locator(".subviews button[data-tab=ways]").click();
  await page.getByTestId("ways").fill("Kiyoshi");
  await expect(page.getByTestId("ways-out")).toContainText("清");
  await page.locator("#tab-works").click();
  await page.locator(".subviews button[data-tab=convert]").click();
  await page.getByTestId("convert").fill("じゅんいち");
  await expect(page.locator("#convert-out")).toContainText("Jun'ichi");
  await page.locator(".subviews button[data-tab=hard]").click();
  await expect(page.getByTestId("hard-out").locator("article").first()).toBeVisible();
});

test("the Japanese page says its words in Japanese", async ({ page }) => {
  await page.goto("ja/?seed=x");
  await expect(page.locator("#tab-lookup")).toHaveText("調べる");
  await expect(page.getByTestId("card").first()).toContainText("歳");
});

test("the demo and its preview show sourced readings", async ({ page }) => {
  for (const path of ["", "ja/"]) {
    await page.goto(`${path}?seed=sakura&count=6`);
    await expect(page.getByRole("heading", { name: "Nanori 名乗り", exact: true }).locator("rt")).toHaveText("なのり");
    await expect(page).toHaveTitle(/Nanori/);
    await expect(page.getByTestId("results").locator(".kanji rt").first()).toBeVisible();
    await expect(page.getByTestId("results").locator(".romaji").first()).toBeVisible();

    await page.locator("#tab-browse").click();
    await page.locator(".subviews [data-tab=ways]").click();
    await page.getByTestId("ways").fill("Satō");
    await expect(page.locator("#ways-out ruby").first().locator("rt")).toHaveText(["さ", "とう"]);
    await expect(page.locator("#readings-intro rt")).toHaveText(["はやし", "しょう"]);
    await page.locator("#readings").fill("明日香");
    await expect(page.locator("#readings-out ruby").first().locator("rt")).toHaveText("あすか");

    await page.locator("#tab-works").click();
    await page.locator(".subviews [data-tab=convert]").click();
    await page.locator("#split").fill("山田太郎");
    await expect(page.locator("#split-out rt")).toHaveText(["やま", "だ", "た", "ろう"]);
    await page.locator("#split").fill("亝亟 伖仉");
    await expect(page.locator("#split-out dd").first()).toHaveText("亝亟");
    await expect(page.locator("#split-out ruby")).toHaveCount(0);
    await page.locator("#check-name").fill("翔太");
    await page.locator("#check-kana").fill("しょうた");
    await expect(page.locator("#check-out rt")).toHaveText(["しょう", "た"]);
    await page.locator("#check-kana").fill("やまだ");
    await expect(page.locator("#check-out ruby")).toHaveCount(0);

    await page.locator("#tab-use").click();
    const preview = page.getByTestId("embed-panel").frameLocator("iframe");
    await expect(preview.locator(".kanji rt").first()).toBeVisible();
    await expect(preview.locator(".romaji").first()).toBeVisible();
  }
});

const KINDS = ["people", "household", "family", "given"];
const katakanaToHiragana = (text: string) => text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
async function readDownload(download: Download) {
  return readFileSync((await download.path())!, "utf8");
}

test("Download TXT and Copy all write one name per line in the chosen format, for every kind", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  for (const kind of KINDS) {
    await page.goto(`?seed=sakura&count=6&kind=${kind}`);
    const cards = page.getByTestId("results").getByTestId("card");
    const count = await cards.count();
    const kanji = await cards.locator(".kanji").evaluateAll((nodes) => nodes.map((n) => { const one = n.cloneNode(true) as HTMLElement; for (const x of one.querySelectorAll("rt, rp")) x.remove(); return one.textContent ?? ""; }));
    const romaji = await cards.locator(".romaji").allTextContents();
    for (const [format, expected] of [
      ["kanji", (i: number) => kanji[i]!],
      ["romaji", (i: number) => romaji[i]!],
      ["both", (i: number) => `${kanji[i]} (${romaji[i]})`],
    ] as const) {
      await page.getByTestId("seg-format").locator(`button[data-value=${format}]`).click();
      const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("txt").click()]);
      expect(download.suggestedFilename()).toBe("nanori-sakura.txt");
      const lines = (await readDownload(download)).trimEnd().split("\n");
      expect(lines).toHaveLength(count);
      for (const [i, line] of lines.entries()) expect(line.replace(/\s+/g, " ")).toBe(expected(i).replace(/\s+/g, " "));
      if (kind === "people" && browserName === "chromium") {
        await page.locator("#copy-all").click();
        await expect(page.locator("#copied")).not.toBeEmpty();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(lines.join("\n"));
      }
    }
  }
});

test("the text format is remembered in the address and in the page settings", async ({ page }) => {
  await page.goto("?seed=sakura&count=6");
  await expect(page.getByTestId("seg-format").locator("button[aria-pressed=true]")).toHaveAttribute("data-value", "both");
  await page.getByTestId("seg-format").locator("button[data-value=romaji]").click();
  expect(page.url()).toContain("format=romaji");
  await page.goto("?seed=sakura&count=6");
  await expect(page.getByTestId("seg-format").locator("button[aria-pressed=true]")).toHaveAttribute("data-value", "romaji");
});

test("kept names stay when New names is pressed, are listed and exported, and survive a reload", async ({ page }) => {
  await page.goto("?seed=sakura&count=6");
  const cards = page.getByTestId("results").getByTestId("card");
  const names = await cards.locator(".romaji").allTextContents();
  await cards.nth(1).getByTestId("keep").click();
  await cards.nth(4).getByTestId("keep").click();
  await expect(page.locator("#kept-count")).toHaveText("(2)");
  await page.getByTestId("again").click();
  await expect(cards).toHaveCount(6);
  const after = await cards.locator(".romaji").allTextContents();
  expect(after.slice(0, 2)).toEqual([names[1], names[4]]);
  expect(after.slice(2).filter((name) => names.includes(name))).toEqual([]);
  await expect(cards.nth(0).getByTestId("keep")).toHaveAttribute("aria-pressed", "true");
  await expect(cards.nth(2).getByTestId("keep")).toHaveAttribute("aria-pressed", "false");

  await page.reload();
  await page.locator("#tab-browse").click();
  await page.locator(".subviews button[data-tab=kept]").click();
  const kept = page.getByTestId("kept-out").getByTestId("card");
  await expect(kept).toHaveCount(2);
  await expect(kept.locator(".romaji")).toHaveText([names[1]!, names[4]!]);
  await page.getByTestId("kept").locator("#kept-seg-format button[data-value=romaji]").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("kept-txt").click()]);
  expect(download.suggestedFilename()).toBe("nanori-kept.txt");
  expect((await readDownload(download)).trimEnd().split("\n")).toEqual([names[1]!, names[4]!]);
  const [csv] = await Promise.all([page.waitForEvent("download"), page.locator("#kept-csv").click()]);
  expect((await readDownload(csv)).trim().split("\n")).toHaveLength(3);
  const [json] = await Promise.all([page.waitForEvent("download"), page.locator("#kept-json").click()]);
  expect(JSON.parse(await readDownload(json))).toHaveLength(2);

  await kept.first().getByTestId("keep").click();
  await expect(kept).toHaveCount(1);
  await page.getByTestId("kept-clear").click();
  await expect(kept).toHaveCount(0);
  await expect(page.getByTestId("kept-out")).toContainText("Nothing kept yet");
  await expect(page.locator("#kept-count")).toHaveText("(0)");
});

test("family names and given names can be kept and exported too", async ({ page }) => {
  await page.goto("?seed=sakura&count=6&kind=family");
  await page.getByTestId("results").getByTestId("card").first().getByTestId("keep").click();
  await page.locator("#tab-browse").click();
  await page.locator(".subviews button[data-tab=kept]").click();
  const [csv] = await Promise.all([page.waitForEvent("download"), page.locator("#kept-csv").click()]);
  expect((await readDownload(csv)).trim().split("\n")[0]).toContain("kanji");
});

function speech(voices: Array<{ lang: string; name: string }>) {
  return `(() => {
    window.__spoken = [];
    const list = ${JSON.stringify(voices)};
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => list, cancel() {}, speak: (u) => window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name }), addEventListener() {} } });
  })()`;
}

test("a speaker button reads the kana aloud, and is hidden when the browser has no Japanese voice", async ({ page }) => {
  await page.addInitScript(speech([{ lang: "en-US", name: "Alex" }, { lang: "ja_JP", name: "Kyoko" }]));
  await page.goto("?seed=sakura&count=6");
  const card = page.getByTestId("results").getByTestId("card").nth(2);
  await card.getByTestId("speak").click();
  const kana = await card.locator(".kana").textContent();
  const spoken = (await page.evaluate(() => (window as unknown as { __spoken: Array<{ text: string; lang: string; voice: string }> }).__spoken))[0]!;
  expect(spoken.lang).toBe("ja-JP");
  expect(spoken.voice).toBe("Kyoko");
  expect(spoken.text).toMatch(/^[ぁ-ゟー ]+$/);
  expect(spoken.text.replace(/ /g, "")).toBe(katakanaToHiragana(kana!).replace(/ /g, ""));
});

test("with no Japanese voice there is no speaker button", async ({ page }) => {
  await page.addInitScript(speech([{ lang: "en-US", name: "Alex" }]));
  await page.goto("?seed=sakura&count=6");
  await expect(page.getByTestId("results").getByTestId("card").first()).toBeVisible();
  await expect(page.getByTestId("speak").first()).toBeHidden();
});

test("a family name with a crest shows it, linked to its page, with +N for the others", async ({ page }) => {
  await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/@johnmorrisdotca\/kamon-crests@[^/]+\/dist\/crests\/[\w-]+\.js$/, async (route) => {
    const id = /crests\/([\w-]+)\.js$/.exec(route.request().url())![1]!;
    await route.fulfill({ body: readFileSync(`node_modules/@johnmorrisdotca/kamon-crests/dist/crests/${id}.js`), contentType: "text/javascript", headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto("?seed=c&count=12&kind=family");
  const maeda = page.getByTestId("results").getByTestId("card").filter({ hasText: "Maeda" });
  const crest = maeda.locator("a.crest").first();
  await expect(crest.locator("svg")).toBeVisible();
  await expect(crest).toHaveAttribute("href", "https://hyakumon.com/mon/7/maru-ni-ume-bachi");
  await expect(maeda.locator(".more")).toHaveText("+1");
  await maeda.locator(".more").click();
  await expect(maeda.locator("a.crest")).toHaveCount(2);
  await expect(maeda.locator("a.crest").nth(1).locator("svg")).toBeVisible();
  await expect(maeda.locator("a.crest").nth(1)).toHaveAttribute("href", "https://hyakumon.com/mon/117/kaga-umebachi");
  await expect(page.getByTestId("results").getByTestId("card").filter({ hasText: "Suzuki" }).locator("a.crest")).toHaveCount(0);
  await page.goto("?seed=c&count=12&kind=given");
  await expect(page.locator("a.crest")).toHaveCount(0);
});

test("an old link and a reload both keep the selected tool", async ({ page }) => {
  for (const tab of ["ways", "kept", "convert", "hard", "embed"]) {
    await page.goto(`?tab=${tab}&seed=x`);
    const panel = page.locator(`[data-panel="${tab}"]`);
    await expect(panel).toBeVisible();
    await page.reload();
    await expect(panel).toBeVisible();
  }
});

test("an address with a tab or a count the page does not have still shows names", async ({ page }) => {
  await page.goto("?tab=nothing&count=many&seed=x");
  await expect(page.getByTestId("card")).toHaveCount(12);
});
