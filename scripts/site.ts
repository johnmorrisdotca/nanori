// Builds the demo into ./site: the English page at the top, the Japanese one in ja/, and the script. Every address is relative.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { renderDemo } from "./page.ts";

rmSync("site", { recursive: true, force: true });
mkdirSync("site/ja", { recursive: true });
writeFileSync("site/index.html", renderDemo("en"));
writeFileSync("site/ja/index.html", renderDemo("ja"));
for (const file of ["family.css", "nanori.css"]) cpSync(`demo/${file}`, `site/${file}`);
await build({ entryPoints: { demo: "demo/demo.ts" }, outdir: "site", bundle: true, format: "esm", target: "es2022", minify: true, legalComments: "none", charset: "utf8", logLevel: "warning" });
writeFileSync("site/.nojekyll", "");
console.log("site/ is ready");
