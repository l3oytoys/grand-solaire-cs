# Ship a change

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

```bash
bash scripts/check.sh                 # seconds: the pages parse, XSS lint. After every edit of public/*.html
ONLY="part of a check's name" node tests/frontend.mjs    # one check (backend.mjs too)
git commit …
bash scripts/test-all.sh              # full suite, three lanes, 8-10 min: run in the background, do not edit code meanwhile
bash scripts/ship.sh                  # merge, push, deploy cs (and gs-crew when crew-site/ changed; `ship.sh crew-site` forces it)
```

- `test-all.sh` notes which code had 4 PASS (telegram, smoke, backend, frontend; crew-fixes prints "part ok"). `ship.sh` refuses any other code, open changes and any other branch than `claude/festive-gates-l6jzie`. A merge that brings code from others means: test again. Wiki changes do not.
- `.claude/hooks/guard.mjs` refuses a direct `wrangler deploy`, a forced push and a push to `main` in Claude sessions; `npm run deploy` is `ship.sh` for everyone. The guard is against mistakes, not a security wall.
- After a deploy: check the live page (new versions can take ~20 s), tell the owner the version id, and that they must close and open the app to get it.
- `bash scripts/d1.sh --command "SELECT …"` reads the live database. Keep queries light.
- Lines like `[agent-proxy] … sparrow.cloudflare.com / workers.cloudflare.com 403` are wrangler telemetry. Ignore them.
- PR #2 (https://github.com/l3oytoys/grand-solaire-cs/pull/2) stays open; merging it is the owner's word.

Schema changes:
1. Append to `schema.sql`. Use `CREATE TABLE IF NOT EXISTS` so it can rerun.
2. Run `npm run db:init` (remote) **before** deploying code that needs the change.

## Start of a session
`git pull`, `npm install` if `node_modules` is missing. No full test run at the start: the released code had 4 PASS.
`main` lacks the wiki, the rules and the crew web, so a session must start from `claude/festive-gates-l6jzie`.

**When `wrangler deploy` fails with code 10013** (seen 2026-12-15 on `/workers/scripts/cs/deployments`): the upload
works, only switching the live version fails. Run `npx wrangler versions upload`, then retry
`POST /accounts/<acct>/workers/scripts/cs/deployments` with `{"strategy":"percentage","versions":[{"version_id":"<id>","percentage":100}]}`
(curl through the proxy) until it says `"success": true`, then check the live page.


## Design skills in the repository (owner 2026-12-25 "install taste skill")
`.claude/skills/design-taste-frontend` (look, layout, browser check) and `.claude/skills/taste-copywriting` (wording) come from github.com/Leonxlnx/taste-skill 2.6.0, commit bada7b7, MIT. It is the compact package built with its own `tools/pack.mjs`: 2 MB, no Stop hook, against 122 MB for the full copy. They load in sessions that start from a branch that holds them. Its scripts write to `.taste-skill/` (ignored by git). The rules here come first: mockups before a redesign, no English/German-only copy, Thai labels through `T()`.
