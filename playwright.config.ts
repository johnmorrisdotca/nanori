// The demo at a phone's width and a desk's. Use NANORI_TEST_PORT for an isolated run.
import { defineConfig, devices } from "@playwright/test";
import { SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";

const PORT = Number(process.env.NANORI_TEST_PORT ?? 8426);
if (!Number.isInteger(PORT) || PORT < 8425 || PORT > 8449) {
  throw new Error("NANORI_TEST_PORT must be in 8425–8449");
}
export default defineConfig({
  testDir: "e2e",
  testMatch: /.*\.demo\.ts/,
  reporter: "list",
  globalSetup: "@johnmorrisdotca/kazoku-ui/testing/global-setup",
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css" } },
  use: { baseURL: `http://127.0.0.1:${PORT}/`, launchOptions: { args: [...SOFTWARE_GL_ARGS] } },
  webServer: { command: `node scripts/dev.ts ${PORT}`, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: false },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desk", use: { viewport: { width: 1366, height: 900 } } },
  ],
});
