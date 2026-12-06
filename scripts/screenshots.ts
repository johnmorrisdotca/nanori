// A phone-size and a desk-size picture of the demo, served on port 8951: `pnpm screenshots` (OUT names the folder; default the day's hand-off folder).
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { chromium } from "@playwright/test";

const PORT = 8951;
const out = process.env.OUT ?? join(homedir(), "Projects", "handoffs", "nanori-2026-12-06");
mkdirSync(out, { recursive: true });
const server = spawn(process.execPath, ["scripts/dev.ts", String(PORT)], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise<void>((ready) => server.stdout!.once("data", () => ready()));
const browser = await chromium.launch();
try {
  for (const [name, viewport, mobile] of [["phone", { width: 390, height: 844 }, true], ["desk", { width: 1366, height: 900 }, false]] as const) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await page.goto(`http://127.0.0.1:${PORT}/?seed=sakura&count=12`);
    await page.locator("[data-testid=card]").first().waitFor();
    await page.screenshot({ path: join(out, `nanori-${name}.png`), fullPage: name === "desk" });
    await page.close();
  }
  console.log(`pictures in ${out}`);
} finally {
  await browser.close();
  server.kill();
}
