import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/data/**"],
      reporter: ["text", "html", "json-summary"],
      thresholds: { lines: 97, branches: 90, functions: 95, statements: 94 },
    },
  },
});
