# Performance after the perf batch: method and results

Base is commit 7d4aa8f. Final is f4b2beb (all eight fixes). Same seeded data, same harness, runs alternated base, final, base, final.

## Setup

- Data, seeded through the HTTP API by `seed.mjs` and `seed-history.mjs` (40 synthetic 1400 px photos from `mkphotos.py`): 2,479 checklist docs, 3,500 issues, 400 cs_log entries, 40,000 extra checklist writes. All 47,609 requests returned 2xx. This is the audit's volume.
- Admin user: `printf 'pw123456\n' | node scripts/add-user.mjs admin Admin --admin --local --persist-to golden`, then `DELETE FROM pwreset`.
- Each server runs `wrangler dev --local` on a fresh copy of that state (`serve.sh`). A tree is a git revision with timing hooks added (`mktree.sh`, `instrument.mjs`).
- Phone: Playwright Chromium, 390x844, DPR 3, touch, CPU throttle 4x. 4G is 9 Mbps down, 1.5 up, 60 ms RTT. 3G is 1.6 Mbps down, 750 kbps up, 150 ms RTT.
- "Tappable" is the time a rAF then setTimeout fires after the first render that has synced data, so layout and paint are included. The audit used the end of the sync emit.
- Every number is the median of 5 alternating runs, with the range. `ab.sh` runs them and `agg.mjs` sums them up.

## Results (base vs final)

| What the user waits for | Base | Final |
|---|---|---|
| Cold open until tappable, 4G | 10,326 ms (9,696-11,990) | 2,477 ms (2,282-2,750) |
| Cold open until tappable, 3G | 11,671 ms (11,291-12,076) | 3,526 ms (3,349-3,902) |
| Warm open until tappable, 4G | 10,343 ms (9,702-10,432) | 2,012 ms (1,777-2,246) |
| Warm open until tappable, 3G | 11,453 ms (10,919-11,770) | 2,317 ms (2,236-2,340) |
| Tap a unit on the map: click to next paint, 4G | 7,808 ms (7,432-8,016) | 352 ms (320-616) |
| Status tap: click to next paint | 7,616 ms (7,216-8,416) | 216 ms (184-368) |
| Status tap: total long-task time | 30,412 ms (28,776-31,111) | 426 ms (350-589) |
| Status tap: renders | 4 | 2 |
| A teammate's change arrives by poll: render | 7,651 ms (7,523-9,608) | 237 ms (222-275) |
| Switch to the map tab | 7,864 ms (6,927-9,306) | 197 ms (187-213) |
| Bytes on a warm open | 313.5 KB | 171.4 KB |
| Fix list photo bytes, first screen (12 photos) | 2,132 KB | 63 KB |
| Fix list photo bytes, 10 screens (25 photos) | 4,440 KB | 132 KB |
| Sync body build, 6,379 docs (node, rows in memory) | 26.3 ms (25.3-32.0) | 15.8 ms (14.3-23.0) |

The photo numbers count only thumbnails, which `seed-thumbs.mjs` made the same way `shrink()` does. They were identical across all 5 runs. Photos uploaded before this batch have no thumbnail and still load full size.

Raw per-run JSON is not committed. Rerun with `./ab.sh <tag> <load|interact|sync|views> <4g|3g> 5 base:<port> final:<port>`.
