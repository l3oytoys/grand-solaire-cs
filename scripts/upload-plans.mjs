// Uploads static/plans/*.webp to the R2 bucket under plans/, where the worker serves /plans/<file>.
// Usage: npm run plans:upload            (remote bucket)
//        npm run plans:upload -- --local (local dev bucket)
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const where = process.argv.includes("--local") ? "--local" : "--remote";
const files = readdirSync("static/plans").filter(f => f.endsWith(".webp"));
for (const f of files) {
  execFileSync("npx", ["wrangler", "r2", "object", "put", `gs-room-ready-photos/plans/${f}`, "--file", `static/plans/${f}`, "--content-type", "image/webp", where], { stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" });
  console.log("uploaded", f);
}
console.log(files.length, "plans");
