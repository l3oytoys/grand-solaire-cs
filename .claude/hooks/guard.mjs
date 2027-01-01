// Before a shell command: a direct deploy, a push to main and a forced push are refused. Deploys go through scripts/ship.sh.
// Text in quotes and heredocs is skipped, so writing or searching these words is fine.
let s = ""; for await (const c of process.stdin) s += c;
const cmd = (JSON.parse(s).tool_input?.command || "")
  .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, "$3").replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, "_");
const at = String.raw`(?:^|[\n;&|(])\s*(?:(?:env|timeout|nohup|npx|time|command)\s+|\d+\s+|\w+=\S*\s+)*`;
const no = (m) => { console.error(m); process.exit(2); };
if (new RegExp(at + String.raw`wrangler\s+(?:deploy|versions\s+deploy)\b`).test(cmd)) no("Deploy with `bash scripts/ship.sh`: it checks the branch and that this code had 4 PASS (wiki/ship.md).");
for (const [p] of cmd.matchAll(new RegExp(at + String.raw`git\s+(?:-\S+\s+\S+\s+)*push\b[^\n;&|]*`, "g"))) {
  if (/\s(--force\S*|-\w*f\w*|\+\S+)(\s|$)/.test(p)) no("No forced push: others work on this branch. Fetch and merge instead.");
  if (/[\s:]main(\s|$)/.test(p)) no("Nothing goes to main from here: production is claude/festive-gates-l6jzie, and merging PR #2 is the owner's call.");
}
