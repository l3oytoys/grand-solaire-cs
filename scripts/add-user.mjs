// Creates or resets a user straight in D1 (the only way to make the first admin; there is no sign-up).
// Usage: npm run user:add -- <id> "<display name>" [--admin] [--local] [--persist-to <dir>]
// The password is read from stdin without echo (piped input works too). Without --local it writes to the remote database.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
// Run wrangler through node, not a shell: on Windows a shell would split the SQL argument at its spaces and quotes.
const WRANGLER = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
import { hashPassword, ID_RE, PW_MIN, PW_MAX } from "../functions/api/auth.js";

const args = process.argv.slice(2), flags = new Set(), pos = [];
let persist = "";
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--persist-to") persist = args[++i] || "";
  else if (args[i].startsWith("--")) flags.add(args[i]);
  else pos.push(args[i]);
}
const [id, name] = pos, bad = [...flags].filter(f => f !== "--admin" && f !== "--local");
const die = (m) => { console.error(m); process.exit(1); };
if (bad.length || pos.length !== 2) die('Usage: npm run user:add -- <id> "<display name>" [--admin] [--local] [--persist-to <dir>]');
if (!ID_RE.test(id)) die("id must be 2-32 characters of a-z 0-9 . _ -");
if (!name.trim() || name.trim().length > 40 || /[\u0000-\u001f]/.test(name)) die("display name must be 1-40 characters on one line");

function readHidden(prompt) {
  return new Promise((resolve) => {
    const inp = process.stdin;
    if (!inp.isTTY) { let s = ""; inp.setEncoding("utf8"); inp.on("data", d => s += d); inp.on("end", () => resolve(s.split(/\r?\n/)[0])); return; }
    process.stderr.write(prompt);
    let s = "";
    inp.setRawMode(true); inp.resume(); inp.setEncoding("utf8");
    inp.on("data", function on(c) {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n") { inp.setRawMode(false); inp.pause(); inp.off("data", on); process.stderr.write("\n"); return resolve(s); }
        if (ch === "\u0003") { process.stderr.write("\n"); process.exit(130); }
        if (ch === "\u007f" || ch === "\b") s = s.slice(0, -1); else s += ch;
      }
    });
  });
}
const pw = await readHidden("Password: ");
if (process.stdin.isTTY && await readHidden("Repeat password: ") !== pw) die("Passwords do not match");
if (pw.length < PW_MIN || pw.length > PW_MAX) die(`Password must be ${PW_MIN}-${PW_MAX} characters`);

const q = (s) => `'${s.replaceAll("'", "''")}'`;
const now = Date.now(), log = JSON.stringify({ name: name.trim(), admin: flags.has("--admin"), off: false, did: ["script"] });
const sql = `DELETE FROM sessions WHERE user = ${q(id)}; INSERT OR REPLACE INTO users (id, name, pw, admin, off, fails, lock, at) VALUES (${q(id)}, ${q(name.trim())}, ${q(await hashPassword(pw))}, ${flags.has("--admin") ? 1 : 0}, 0, 0, 0, ${now}); INSERT INTO audit (col, id, op, data, at, who) VALUES ('users', ${q(id)}, 'set', ${q(log)}, ${now}, '(command line)');`;
const cmd = ["d1", "execute", "gs-room-ready", flags.has("--local") ? "--local" : "--remote", ...(persist ? ["--persist-to", persist] : []), "--command", sql];
execFileSync(process.execPath, [WRANGLER, ...cmd], { stdio: ["ignore", "inherit", "inherit"] });
console.log(`${flags.has("--admin") ? "admin" : "user"} ${id} saved`);
