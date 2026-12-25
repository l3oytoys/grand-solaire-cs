# Ship a change

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

```bash
cd grand-solaire-cs
git checkout claude/festive-gates-l6jzie          # the working branch; PR #2 is open from it
# ... edit ...
npm test 2>&1 | tee /tmp/t.log; grep -cE '^PASS' /tmp/t.log   # must print 4 (telegram, smoke, backend, frontend); lint prints "lint:xss ok" first, crew-fixes prints "part ok"
git add -A && git commit -m "…" && git push
npx wrangler deploy                                # prints "Current Version ID: …"; tell the owner that id
npx wrangler deploy -c crew-site/wrangler.toml     # only when crew-site/ changed (contractor address gs-crew)
```

Cloud (Claude) sessions:
- Cloudflare auth is injected by the proxy. Use these with the commands above:
  - `CLOUDFLARE_API_TOKEN=dummy-token-replaced-by-proxy`
  - `CLOUDFLARE_ACCOUNT_ID=9f67c976ec62a2488dc371d23bb80d5f`
- Lines like `[agent-proxy] … sparrow.cloudflare.com / workers.cloudflare.com 403` are wrangler telemetry. Ignore them.

Repository and PR rules:
- Repo: `l3oytoys/grand-solaire-cs`. Branch `claude/festive-gates-l6jzie`.
- PR #2 is open: https://github.com/l3oytoys/grand-solaire-cs/pull/2
- Do not merge without the owner's ask.
- Never put a model name in commits or PRs.

Schema changes:
1. Append to `schema.sql`. Use `CREATE TABLE IF NOT EXISTS` so it can rerun.
2. Run `npm run db:init` (remote) **before** deploying code that needs the change.

## Start of a session

1. `git pull` on `claude/festive-gates-l6jzie`, then run `npm install`.
2. Run `npm test` once and check you get 4 PASS before changing anything.
3. Read [owner](owner.md) and [traps](traps.md) again. Then read the owner's latest message and answer in Thai.
4. Update the wiki page it belongs to (and [log](log.md)) when you ship something, learn a trap, or the owner decides an open item.

**When `wrangler deploy` fails with code 10013** (seen 2026-12-15 on `/workers/scripts/cs/deployments`): the upload
works, only switching the live version fails. Run `npx wrangler versions upload`, then retry
`POST /accounts/<acct>/workers/scripts/cs/deployments` with `{"strategy":"percentage","versions":[{"version_id":"<id>","percentage":100}]}`
(curl through the proxy) until it says `"success": true`, then check the live page.

- Faster full test (2026-12-22): the suites use their own port, database and browser, so run three lanes at once: lint-xss + telegram + smoke, `tests/backend.mjs`, `tests/frontend.mjs`. The 4 PASS lines and `lint:xss ok` must all appear. Start the lanes about 15 s apart: started together, two `wrangler dev` took the same port and one exited ("Address already in use"). Do not edit code meanwhile.

## Design skills in the repository (owner 2026-12-25 "install taste skill")
`.claude/skills/design-taste-frontend` (look, layout, browser check) and `.claude/skills/taste-copywriting` (wording) come from github.com/Leonxlnx/taste-skill 2.6.0, commit bada7b7, MIT. It is the compact package built with its own `tools/pack.mjs`: 2 MB, no Stop hook, against 122 MB for the full copy. They load in sessions that start from a branch that holds them. Its scripts write to `.taste-skill/` (ignored by git). The rules here come first: mockups before a redesign, no English/German-only copy, Thai labels through `T()`.
