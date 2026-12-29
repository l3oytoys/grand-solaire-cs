# Full suite in three lanes (8-10 min). On 4 PASS it notes which code passed; scripts/ship.sh deploys only that code.
# Run it in the background and do not edit code meanwhile. Never run two at once.
cd "$(git rev-parse --show-toplevel)" || exit 1
unset ONLY; L=${GS_LOGS:-${TMPDIR:-/tmp}/gs-test-logs}; mkdir -p "$L"; H=$(bash scripts/code-hash.sh)
bash scripts/check.sh > "$L/check.log" 2>&1 || { cat "$L/check.log"; exit 1; }
(node tests/telegram.mjs && node tests/smoke.mjs && node tests/crew-fixes.mjs) > "$L/light.log" 2>&1 & a=$!
(sleep 12; KEEP_GOING=1 node tests/backend.mjs) > "$L/back.log" 2>&1 & b=$!   # apart: two dev servers once took the same port
(sleep 24; KEEP_GOING=1 node tests/frontend.mjs) > "$L/front.log" 2>&1 & c=$!
bad=0; wait $a || bad=1; wait $b || bad=1; wait $c || bad=1
n=$(cat "$L"/{light,back,front}.log | grep -cE '^PASS'); echo "PASS=$n logs: $L"
if [ $bad = 1 ] || [ "$n" != 4 ]; then grep -n -A6 'FAILED\|^FAIL' "$L"/{light,back,front}.log | head -60; exit 1; fi
[ "$(bash scripts/code-hash.sh)" = "$H" ] || { echo "The code changed during the run: run it again."; exit 1; }
echo "$H" > "$(git rev-parse --git-dir)/gs-tested"; echo "4 PASS, ready to ship"
