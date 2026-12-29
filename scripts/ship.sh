# Deploy: commit first, then `bash scripts/ship.sh`. It refuses the wrong branch, open changes, and code that has not had 4 PASS.
cd "$(git rev-parse --show-toplevel)" || exit 1
B=claude/festive-gates-l6jzie; T="$(git rev-parse --git-dir)/gs-tested"
stop() { echo "STOP: $1"; exit 1; }
[ "$(git branch --show-current)" = "$B" ] || stop "deploy only from $B"
[ -z "$(git status --porcelain)" ] || stop "commit your changes first"
git fetch -q origin "$B" || stop "no contact with GitHub"
OLD=$(git rev-parse FETCH_HEAD); git merge --no-edit FETCH_HEAD | tail -1; [ "${PIPESTATUS[0]}" = 0 ] || stop "merge conflict"
[ "$(cat "$T" 2>/dev/null)" = "$(bash scripts/code-hash.sh)" ] || stop "this code has not passed scripts/test-all.sh (or the merge brought new code)"
[ "$1" = check ] && { echo "ready to ship"; exit 0; }
if [ "$CLAUDE_CODE_REMOTE" = true ]; then export CLOUDFLARE_API_TOKEN=dummy-token-replaced-by-proxy CLOUDFLARE_ACCOUNT_ID=9f67c976ec62a2488dc371d23bb80d5f; fi
git push -q origin "$B" || stop "push failed"
deploy() { for i in 1 2 3 4; do O=$(npx wrangler deploy "$@" 2>&1); echo "$O" | grep -E 'Version ID|code:' && echo "$O" | grep -q 'Version ID' && return 0; sleep 20; done; echo "$O" | tail -15; return 1; }
deploy || stop "deploy failed (wiki/ship.md: code 10013)"
if [ "$1" = crew-site ] || ! git diff --quiet "$OLD" HEAD -- crew-site; then deploy -c crew-site/wrangler.toml || stop "crew-site deploy failed"; fi
