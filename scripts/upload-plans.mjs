// Uploads static/plans/*.webp to the R2 bucket under plans/, where the worker serves /plans/<file>.
// Usage: npm run plans:upload -- --remote (live bucket)
//        npm run plans:upload -- --local  (local dev bucket)
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const WRANGLER = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
const where = ["--local", "--remote"].filter(f => process.argv.includes(f));
if (where.length !== 1) { console.error("Usage: npm run plans:upload -- (--local | --remote)"); process.exit(1); }
const files = readdirSync("static/plans").filter(f => f.endsWith(".webp"));
for (const f of files) {
  execFileSync(process.execPath, [WRANGLER, "r2", "object", "put", `gs-room-ready-photos/plans/${f}`, "--file", `static/plans/${f}`, "--content-type", "image/webp", where[0]], { stdio: ["ignore", "ignore", "inherit"] });
  console.log("uploaded", f);
}
console.log(files.length, "plans");
