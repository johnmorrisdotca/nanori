// The demo in a browser, at a phone's width and a desk's, served on this package's test port (8951).
import { defineConfig, devices } from "@playwright/test";

const PORT = 8951;
export default defineConfig({
  testDir: "e2e",
  testMatch: /.*\.demo\.ts/,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${PORT}/` },
  webServer: { command: `node scripts/dev.ts ${PORT}`, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: false },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desk", use: { viewport: { width: 1366, height: 900 } } },
  ],
});
