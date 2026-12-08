// Builds the demo into ./site: the English page at the top, the Japanese one in ja/, the embed page, and the scripts. Every address is relative.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { crestTable, installedVersion } from "./crest-table.ts";
import { renderDemo, renderEmbed } from "./page.ts";

const version = (JSON.parse(readFileSync("package.json", "utf8")) as { version: string }).version;
rmSync("site", { recursive: true, force: true });
mkdirSync("site/ja", { recursive: true });
writeFileSync("site/index.html", renderDemo("en"));
writeFileSync("site/ja/index.html", renderDemo("ja"));
writeFileSync("site/embed.html", renderEmbed());
for (const file of ["family.css", "nanori.css", "embed.css"]) cpSync(`demo/${file}`, `site/${file}`);
const common = { outdir: "site", bundle: true, format: "esm", target: "es2022", minify: true, legalComments: "none", charset: "utf8", logLevel: "warning" } as const;
const crests = crestTable(installedVersion());
console.log(`crest table: ${Object.keys(crests.crests).length} family names, ${JSON.stringify(crests).length} bytes`);
await build({ ...common, entryPoints: { demo: "demo/demo.ts" }, define: { __VERSION__: JSON.stringify(version), __CRESTS__: JSON.stringify(crests) } });
await build({ ...common, entryPoints: { embed: "demo/embed.ts" } });
// The header's language picker and theme switch, and the page frame, as one small module for the pages the docs build (they load site/kazoku-parts.js).
await build({
  ...common,
  stdin: {
    contents: 'import "@johnmorrisdotca/kazoku-ui/language-picker/define";\nimport "@johnmorrisdotca/kazoku-ui/theme-switch/define";\nimport "@johnmorrisdotca/kazoku-ui/page-frame/define";\n',
    resolveDir: process.cwd(),
  },
  outfile: "site/kazoku-parts.js",
  outdir: undefined,
});
writeFileSync("site/.nojekyll", "");
console.log("site/ is ready");
