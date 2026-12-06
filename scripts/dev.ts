// A static server for ./site on this package's ports only (8950 to 8974): `node scripts/dev.ts 8950`. The port must be named.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import process from "node:process";

const port = Number(process.argv[2] ?? process.env.PORT);
if (!Number.isInteger(port) || port < 8950 || port > 8974) throw new Error("Name a port in 8950–8974: node scripts/dev.ts 8950");
const root = resolve("site");
const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
export const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    const file = resolve(root, `.${path.endsWith("/") ? `${path}index.html` : path}`);
    if (file !== root && !file.startsWith(`${root}${sep}`)) return void res.writeHead(403).end();
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Nanori: http://127.0.0.1:${port}/`));
