// After tsc: the command line gets its #! line and may be run.
import { chmodSync, readFileSync, writeFileSync } from "node:fs";

const file = "dist/cli.js";
const text = readFileSync(file, "utf8");
if (!text.startsWith("#!")) writeFileSync(file, `#!/usr/bin/env node\n${text}`);
chmodSync(file, 0o755);
