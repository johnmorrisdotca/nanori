// Every way of using the package that the guides show, run against the package as npm packs it: the files in examples/ are copied beside a copy of the packed package
// (.usage/node_modules/@johnmorrisdotca/nanori) and each one is built, type-checked or run, and the ones with a page are opened in a browser, which must show names. The guides must
// hold these files' text, word for word, so what a reader copies is what was tested.
// `pnpm test:usage` (builds the package and the site first). One browser, one page at a time.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chromium } from "@playwright/test";
import { build as esbuild } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (...parts) => join(root, ...parts);
const usage = at(".usage");
const NAME = "@johnmorrisdotca/nanori";
const require = createRequire(import.meta.url);

/** Run a program and, if it fails, say what it printed. */
const sh = (program, args, cwd) => {
  try {
    return execFileSync(program, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    throw new Error(`${program} ${args.join(" ")} failed:\n${error.stdout ?? ""}${error.stderr ?? ""}`);
  }
};

// Chromium draws in software, never on the machine's graphics card (a GPU kernel panic on 2026-11-02).
const SOFTWARE_GL_ARGS = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
];

const only = process.argv.slice(2);
const results = [];
const failures = [];
const step = async (name, run) => {
  if (only.length > 0 && !only.includes(name)) return;
  const started = Date.now();
  try {
    await run();
    results.push(`ok   ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
    results.push(`FAIL ${name}`);
  }
  console.log(results[results.length - 1]);
};

// 1. The package as npm packs it, installed beside the examples.
rmSync(usage, { recursive: true, force: true });
mkdirSync(usage, { recursive: true });
const packed = JSON.parse(
  execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", usage], {
    cwd: root,
    encoding: "utf8",
  }),
);
const tarball = join(usage, packed[0].filename);
const installed = join(usage, "node_modules", "@johnmorrisdotca", "nanori");
mkdirSync(installed, { recursive: true });
execFileSync("tar", ["-xzf", tarball, "-C", installed, "--strip-components=1"]);
cpSync(at("examples"), join(usage, "examples"), { recursive: true });
const examples = (name) => join(usage, "examples", name);

// 2. A page that is a folder of built files, served to the browser without a port.
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
const serve = async (page, origin, folder, prefix = "") => {
  await page.route(`${origin}${prefix}/**`, (route) => {
    const pathname = new URL(route.request().url()).pathname.slice(prefix.length);
    const file = join(folder, decodeURIComponent(pathname.endsWith("/") ? `${pathname}index.html` : pathname));
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? "application/octet-stream" });
  });
};

let browser;
const opened = async (run) => {
  browser ??= await chromium.launch({ args: SOFTWARE_GL_ARGS });
  const context = await browser.newContext({ viewport: { width: 800, height: 700 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  try {
    await run(page, errors);
  } finally {
    await context.close();
  }
  if (errors.length > 0) throw new Error(`the page reported errors:\n${errors.join("\n")}`);
};

// The first of the five people the examples ask for (seed "demo", ages counted to 2026-12-07).
const FIRST = "永野 貴子 Nagano Takako";
/** Names are drawn: a list of five, the first of them the one this seed always gives. */
const seesNames = async (page, selector = "#people") => {
  const items = page.locator(`${selector} li`);
  await items.first().waitFor({ state: "attached", timeout: 60_000 });
  const texts = await items.allTextContents();
  if (texts.length !== 5) throw new Error(`the list has ${texts.length} names, not 5: ${texts.join(" | ")}`);
  if (texts[0] !== FIRST) throw new Error(`the first name is ${texts[0]}, not ${FIRST}`);
};

/** A CDN's answer: a file of the installed package, under the address the page asks for. */
const cdn = async (page, host, base) => {
  await page.route(`${host}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    const file = pathname.startsWith(base) ? join(installed, pathname.slice(base.length)) : "";
    if (file === "" || !existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(file), contentType: "text/javascript" });
  });
};
const showPage = async (page, file) => {
  await page.route("https://page.test/**", (route) =>
    route.fulfill({ body: readFileSync(join(examples(""), file), "utf8"), contentType: "text/html" }),
  );
  await page.goto("https://page.test/");
};

await step("node", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "people.mjs")], {
    cwd: usage,
    encoding: "utf8",
  }).trim();
  const lines = out.split("\n");
  if (lines.length !== 3 || lines[0] !== FIRST) throw new Error(`unexpected output: ${out}`);
});

await step("typescript", async () => {
  writeFileSync(
    join(examples("typescript"), "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "esnext",
        moduleResolution: "bundler",
        strict: true,
        noEmit: true,
        lib: ["es2023", "dom", "dom.iterable"],
        types: [],
        skipLibCheck: true,
      },
      include: ["index.ts"],
    }),
  );
  sh(
    process.execPath,
    [require.resolve("typescript/bin/tsc"), "-p", join(examples("typescript"), "tsconfig.json")],
    usage,
  );
  // The same file, run: its types erased, it is plain JavaScript to Node.
  const out = join(usage, "out", "typescript.mjs");
  await esbuild({
    entryPoints: [join(examples("typescript"), "index.ts")],
    outfile: out,
    format: "esm",
    platform: "node",
    logLevel: "silent",
  });
  const run = execFileSync(process.execPath, [out], {
    cwd: usage,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (!/^.+ 19[2-8]\d true$/.test(run.trim())) throw new Error(`unexpected output: ${run}`);
});

await step("cdn-jsdelivr", () =>
  opened(async (page) => {
    await cdn(page, "https://cdn.jsdelivr.net", "/npm/@johnmorrisdotca/nanori/");
    await showPage(page, "cdn-jsdelivr.html");
    await seesNames(page);
  }),
);

await step("cdn-unpkg", () =>
  opened(async (page) => {
    await cdn(page, "https://unpkg.com", "/@johnmorrisdotca/nanori/");
    await showPage(page, "cdn-unpkg.html");
    await page.locator("#converted").filter({ hasText: "Yamada" }).waitFor({ timeout: 60_000 });
    const text = (await page.locator("#converted").textContent()) ?? "";
    if (!text.includes("ヤマダ") || !text.includes("Yamada Tarō")) throw new Error(`the converted line is wrong: ${text}`);
  }),
);

await step("iframe", () => {
  if (!existsSync(at("site", "embed.html"))) throw new Error("site/ is not built: `pnpm test:usage` builds it");
  return opened(async (page) => {
    await serve(page, "https://johnmorrisdotca.github.io", at("site"), "/nanori");
    await showPage(page, "iframe.html");
    const frame = page.frameLocator("iframe");
    await frame.locator("[data-testid=card]").first().waitFor({ timeout: 60_000 });
    const cards = await frame.locator("[data-testid=card]").allTextContents();
    if (cards.length !== 3) throw new Error(`the embed ignored count=3: ${cards.length} cards`);
    for (const card of cards) if (!/19[2-8]\d/.test(card)) throw new Error(`the embed ignored era=showa: ${card}`);
  });
});

// The bundlers and frameworks: built, then opened.
const { build: viteBuild } = await import("vite");
const viteApp = async (name, plugins = [], selector = "#people") => {
  const dir = examples(name);
  const out = join(usage, "out", name);
  await viteBuild({
    root: dir,
    plugins,
    logLevel: "warn",
    build: { outDir: out, emptyOutDir: true },
    base: "./",
    configFile: false,
  });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await seesNames(page, selector);
  });
};

await step("vite", () => viteApp("vite"));
await step("react", () => viteApp("react"));
await step("vue", async () => viteApp("vue", [(await import("@vitejs/plugin-vue")).default()]));
await step("svelte", async () => viteApp("svelte", [(await import("@sveltejs/vite-plugin-svelte")).svelte()]));

await step("react-ssr", async () => {
  const out = join(usage, "out", "ssr-react.mjs");
  await esbuild({
    entryPoints: [join(examples("react"), "ssr.tsx")],
    outfile: out,
    bundle: true,
    platform: "node",
    format: "esm",
    jsx: "automatic",
    absWorkingDir: root,
    logLevel: "silent",
    external: ["react", "react-dom", "react-dom/*", "@johnmorrisdotca/nanori", "@johnmorrisdotca/nanori/*"],
    splitting: false,
  });
  const html = execFileSync(process.execPath, [out], { cwd: usage, encoding: "utf8" });
  if (!html.includes("<ul") || !html.replaceAll("<!-- -->", "").includes(FIRST))
    throw new Error(`the server render lost the names: ${html.slice(0, 300)}`);
});

await step("webpack", async () => {
  const { default: webpack } = await import("webpack");
  const dir = examples("webpack");
  const config = (await import(pathToFileURL(join(dir, "webpack.config.mjs")).href)).default;
  const out = join(usage, "out", "webpack");
  const stats = await new Promise((resolve, reject) => {
    webpack({ ...config, context: dir, output: { ...config.output, path: out } }, (error, result) =>
      error || !result ? reject(error ?? new Error("no result")) : resolve(result),
    );
  });
  if (stats.hasErrors()) throw new Error(stats.toString({ colors: false, errors: true }));
  writeFileSync(
    join(out, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8" /></head><body><script src="main.js"></script></body></html>`,
  );
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await seesNames(page);
  });
});

await step("angular", async () => {
  const dir = examples("angular");
  const out = join(usage, "out", "angular");
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "esnext",
        experimentalDecorators: true,
        useDefineForClassFields: false,
      },
    }),
  );
  await esbuild({
    entryPoints: [join(dir, "main.ts")],
    outdir: out,
    bundle: true,
    splitting: true,
    format: "esm",
    tsconfig: join(dir, "tsconfig.json"),
    absWorkingDir: root,
    logLevel: "silent",
    minify: true,
  });
  writeFileSync(join(out, "index.html"), readFileSync(join(dir, "index.html")));
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await seesNames(page);
  });
});

await browser?.close();

// 3. The guides hold what was tested, word for word.
const everything = only.length === 0;
const FILES = {
  "cdn-jsdelivr.html": ["README.md", "docs/guides/html-and-cdn.md", "docs/guides/ja/html-and-cdn.md"],
  "cdn-unpkg.html": ["docs/guides/html-and-cdn.md", "docs/guides/ja/html-and-cdn.md"],
  "iframe.html": ["README.md", "docs/guides/embed-in-an-iframe.md", "docs/guides/ja/embed-in-an-iframe.md"],
  "vite/main.ts": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "vite/index.html": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "webpack/src/index.js": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "webpack/webpack.config.mjs": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "react/PeopleList.tsx": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "react/ssr.tsx": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "vue/PeopleList.vue": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "vue/main.ts": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "svelte/PeopleList.svelte": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "angular/people-list.component.ts": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "typescript/index.ts": ["docs/guides/typescript-and-node.md", "docs/guides/ja/typescript-and-node.md"],
  "node/people.mjs": ["docs/guides/typescript-and-node.md", "docs/guides/ja/typescript-and-node.md"],
};
const normal = (text) => text.replace(/\r\n/g, "\n").trim();
for (const [file, places] of everything ? Object.entries(FILES) : []) {
  const code = normal(readFileSync(at("examples", file), "utf8"));
  for (const place of places) {
    if (!normal(readFileSync(at(place), "utf8")).includes(code))
      failures.push(`${place} does not hold examples/${file} word for word`);
  }
}
const unlisted = (folder) =>
  readdirSync(at("examples", folder), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? unlisted(join(folder, entry.name))
      : [relative("", join(folder, entry.name)).split("\\").join("/")],
  );
const known = new Set([
  ...Object.keys(FILES),
  "angular/index.html",
  "angular/main.ts",
  "react/index.html",
  "react/main.tsx",
  "svelte/index.html",
  "svelte/main.ts",
  "vue/index.html",
]);
for (const file of everything ? unlisted("") : [])
  if (!known.has(file))
    failures.push(`examples/${file} is not listed in scripts/check-usage.mjs: say where the guides show it`);

console.log(
  failures.length === 0
    ? `\nusage ok: ${results.length} ways to use ${NAME}`
    : `\n${failures.length} failure${failures.length === 1 ? "" : "s"}:\n- ${failures.join("\n- ")}`,
);
if (failures.length > 0) process.exit(1);
