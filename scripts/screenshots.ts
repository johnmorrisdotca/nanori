// The README's pictures: the demo at a phone's width and a desk's, light and dark, served on port 8427 and written to docs/images/. `pnpm screenshots`.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import process from "node:process";
import { chromium } from "@playwright/test";

const PORT = 8427;
const out = "docs/images";
mkdirSync(out, { recursive: true });
const server = spawn(process.execPath, ["scripts/dev.ts", String(PORT)], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise<void>((ready) => server.stdout!.once("data", () => ready()));
// Chromium draws in software, never on the machine's graphics card.
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
try {
  for (const [name, viewport, mobile] of [["phone", { width: 390, height: 844 }, true], ["desk", { width: 1100, height: 760 }, false]] as const) {
    for (const scheme of ["light", "dark"] as const) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, colorScheme: scheme, reducedMotion: "reduce" });
      await page.goto(`http://127.0.0.1:${PORT}/?seed=sakura&count=12`);
      await page.locator("[data-testid=card]").first().waitFor();
      await page.screenshot({ path: `${out}/${name}-${scheme}.png` });
      await page.close();
    }
  }
  console.log(`pictures in ${out}`);
} finally {
  await browser.close();
  server.kill();
}
