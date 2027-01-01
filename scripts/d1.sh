# The live database: bash scripts/d1.sh --command "SELECT …". Reads only, unless the owner asked for that change (then add audit rows).
cd "$(git rev-parse --show-toplevel)" || exit 1
if [ "$CLAUDE_CODE_REMOTE" = true ]; then export CLOUDFLARE_API_TOKEN=dummy-token-replaced-by-proxy CLOUDFLARE_ACCOUNT_ID=9f67c976ec62a2488dc371d23bb80d5f; fi
npx wrangler d1 execute gs-room-ready --remote --json "$@"
