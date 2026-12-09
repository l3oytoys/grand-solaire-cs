# Grand Solaire CS: performance audit (phones on site)

Goal: the CS team uses the app on mid-range phones over mobile data, so every screen and tap should feel instant. This audit measures where time and bytes go at production-like data volume. It ranks the findings by how much a user feels them.

## Verdict

One function makes the app unusable on a phone today. `issOf()` (public/index.html line 824) scans every issue for every unit on every `render()`. With 2,479 units and 3,500 issues, each render freezes a 4x-throttled phone for about 6 to 7 seconds. Render runs when the app opens, when you open a unit, 4 times per checklist tap, and on every 15-second poll that brings a teammate's change. A one-line index cuts each of those by 7 to 9 times, and the DOM it renders is byte-identical. After that, the biggest costs are photo thumbnails that download the full 1400 px image, and re-downloading about 310 KB on every app open.

## Setup and method

- Copy of the repo at `perf-repo/` (instrumented) and `perf-fix/` (prototype fixes), both run with `wrangler dev --local`. The original checkout was not touched (`git status` is clean).
- Data was seeded through the HTTP API by `seed.mjs` and `seed-history.mjs`. It holds 2,479 r2 checklist docs (every unit in units.json), 3,500 issues with 0 to 4 photo ids each (20% also have fix photos), 400 cs_log entries, 40 photos uploaded to local R2, and 47,570 audit rows. All 47,609 requests returned 2xx (error count printed by the scripts).
- Photos are synthetic JPEGs at the app's upload size: long edge 1400 px, quality 78, the same as `shrink()`. They average 178 KB (`mkphotos.py`). Real phone photos at that size are usually 150 to 400 KB, so the photo byte numbers are conservative.
- Phone emulation is Playwright Chromium at 390x844, DPR 3, touch, CDP CPU throttle 4x, and one of two network profiles. "4G" is 9 Mbps down, 1.5 Mbps up, 60 ms RTT (DevTools Fast 4G). "3G" is 1.6 Mbps down, 750 kbps up, 150 ms RTT (Lighthouse mobile). Local wrangler gzips HTML and JSON as the Cloudflare edge does, so the byte counts are on-the-wire sizes.
- Instrumentation in the copy wraps `render()` (`window.__R`) and the sync `emit()` (`window.__E`). Long tasks and Event Timing come from PerformanceObservers. "Live" means the first sync has rendered. "Map" means the map has painted from units.json, but it is not yet tappable.
- Repeats: 5 runs per side, with A/B runs interleaved (base, fix, base, fix). Each result reads median, then range.
- Noise: three other auditors shared this 4-core box, with load average between 0.6 and 2.5. Interleaving spreads that noise across both sides. Every effect below is 5 to 10 times larger than its run-to-run range.
- Limits of the environment: D1 here is local SQLite, so production adds D1 network latency of roughly tens of ms per query. CPU 4x on this host stands in for a mid-range phone. It is a convention, not a calibrated device.
- Harness and scripts, all in this folder: `harness.mjs` (load, interact, sync, views), `profile.mjs` (CDP CPU profile, used only to find limiters and never for reported timings), `equal.mjs` (checks the prototype renders the same DOM), `photos.mjs`, `waterfall.mjs`, `srvbench.mjs`, and `prototype.diff`. The raw JSON results are `load-*.json`, `ab-*.json`, `interact-4g.json`, `sync-4g*.json`, and `views-4g.json`.

## Findings, ranked by user-felt impact

### 1. Every render() freezes the phone for 6 to 7 s: `issOf` is O(units x issues). Critical.

Numbers (4x CPU, 4G, n=5 interleaved, base then prototype):

| What the user does | Base | With indexed issOf |
|---|---|---|
| Open app, cold: time until live data is tappable | 7,962 ms (7,595 to 8,103) | 2,215 ms (2,213 to 2,422) |
| Open app, warm | 7,893 ms (6,861 to 8,271) | 1,806 ms (1,687 to 2,069) |
| Longest main-thread task during load | 6,639 ms (6,243 to 6,774) | 970 ms (872 to 1,052) |
| Tap a unit on the map (click to next paint, Event Timing) | 6,592 ms (6,040 to 7,216) | 912 ms (808 to 952) |
| Set an item's status in the item sheet (click to next paint) | 6,576 ms (5,504 to 7,232) | 712 ms (688 to 832) |
| Same tap: total long-task time it causes | 25,510 ms (23,625 to 26,570) | 2,672 ms (2,578 to 2,946) |
| A teammate's change arrives by poll: one render | 6,444 ms (6,332 to 6,732) | 764 ms (704 to 874) |
| Switch to the map tab | 6,442 ms (5,864 to 6,476) | 630 ms (591 to 717) |
| Switch to the by-item tab | 6,044 ms (5,568 to 6,490) | 594 ms (577 to 711) |
| 3G cold open, live | 9,513 ms (8,988 to 9,956) | 3,692 ms (3,665 to 3,858) |

The limiter comes from a CPU profile of a cold load, unthrottled. `issOf` takes 58.7% of all self time, and its call chain `renderMap -> cellLook -> openOf -> issOf` takes 1,234 ms of the 1,509 ms render. `cellLook()` calls `openOf(u.k)` for each of the 2,479 map cells. Each call runs `Object.entries(ISS)` (a new 3,500-entry array), filters it, and sorts it. That is about 8.7 million entry visits and 2,479 large allocations per render, and `fixedOf`, `renderRecent`, and `biView`'s `nF()` repeat the pattern. The cost grows with units times issues, so it gets worse as defects pile up. Before the first sync `ISS` is empty, and the same render takes 77 to 138 ms.

Before the fix, the user sees the map painted at about 1 s on 4G (about 1.8 s on 3G). Taps are then ignored for the next 6 to 7 s. On a team where someone taps something every 15 s, each phone is frozen about 6.4 s of every 15 s poll cycle.

Fix: build the per-unit index once per render through the existing `mc()` memo. Prototype line (in `prototype.diff`):

```js
const issOf=k=>(mc("ISSIX",()=>{const m=new Map();for(const e of Object.entries(ISS)){const a=m.get(e[1].k);a?a.push(e):m.set(e[1].k,[e])}for(const a of m.values())a.sort((a,b)=>(b[1].at||0)-(a[1].at||0));return m}).get(k)||[]).slice();
```

`equal.mjs` confirms the map (320,266 chars), a unit view, the by-item view (187,469), and the fix list (282,302) render byte-identical HTML to the base. One caveat for the real change: `mc` clears on the next microtask, so code that mutates `ISS` and then calls `issOf` in the same synchronous task would read a stale index. `render()` already clears `MC` first. A cleaner shape keeps the index next to `ISS` and rebuilds it in the issues `onSnapshot` and in `upd()`/`cmNote()`.

### 2. One status tap runs 4 full renders. High (after #1).

Number: the item-sheet status tap (`data-st`) produces 4 real renders (instrumented `__R`, same in all 5 runs). In the base they are 5.5, 5.7, 6.4, and 5.5 s at 4x, so the phone stays busy for about 25 s per tap. With fix #1 applied, the tap still costs 2.7 s of main-thread work.

Limiter, traced in code. `save()` renders optimistically. `db.set()` then calls `emit(r2)`, which renders again with the same data. `cmNote()` writes the status note, and its `emit(issues)` renders a third time. Finally the click handler (line 1115) calls `render()` itself.

Fix: render once after the whole tap. Skip the `emit` render when the server ack only confirms the optimistic doc. Batch the note write with the item write, or skip its emit render. Drop the trailing `render()`, or coalesce through `requestAnimationFrame`. Expected effect (inferred): 4 renders down to 1 or 2, so about 0.7 to 1.4 s of main-thread work per tap at 4x after #1, versus 2.7 s.

### 3. Photo thumbnails download the full 1400 px photo. High on mobile data.

Numbers: thumbnails display at 56 CSS px (`.ph img`), but the image loaded is 1400x1050 (`naturalWidth` measured). Scrolling the Fix list on a phone fetched 12 photos (2.13 MB) for the first screen and 25 photos (4.44 MB) over 10 screens. The seed reuses 40 photos, so production, where every defect has its own photos, would download more. The same 1400 px JPEG resized to 228 px (76 px x DPR 3) at quality 70 is about 4 KB for these synthetic images, likely 8 to 15 KB for real photos. At 3G speed (200 KB/s), the first screen of thumbnails takes about 10.7 s to arrive. On 4G it takes about 1.9 s.

Limiter: `photos()`, `fxRow`, `phEdit`, and the unit history all use `/api/blob/<id>` with no size variant. `upload.js` stores one size only. In Telegram mode it keeps only `sizes[sizes.length-1]`, the largest, and drops Telegram's own 90/320/800 px variants.

Fix options:
- (a) In `uploadAll`, have `shrink()` also produce a 240 px JPEG and upload it as a second blob. Store `[full, thumb]`, or a `t`-prefixed id convention, and use the thumbnail in grids.
- (b) In Telegram mode, keep the 320 px `file_id` from `d.result.photo` next to the largest one.
- (c) Use Cloudflare Image Resizing in front of `/api/blob` with a width parameter. This is a paid feature.

Expected effect: thumbnail bytes drop about 15 to 40 times, so the first Fix screen goes from about 2.1 MB to about 0.1 to 0.2 MB. Existing photos keep the full-size fallback.

### 4. Every app open re-downloads about 310 KB: no validators on index.html and units.json, and a full sync each time. High on 3G.

Numbers:
- Cold load is 433 KB on the wire: index.html 105.9 KB, `/api/sync` 170.3 KB, Google Fonts 102.9 KB, units.json 34.5 KB, logo 19.5 KB.
- A warm reload is still 311.5 KB, because index.html (105.9 KB), units.json (34.5 KB), and sync (170.3 KB) all transfer again. Only the fonts and logo come from cache.
- `/api/sync?since=0` is 1,614,201 bytes raw and 170 KB gzipped (6,379 docs). Server time locally is about 46 ms (36 to 62 ms, n=7).

Limiter for HTML and units.json: they are served `cache-control: no-cache` with no `ETag` or `Last-Modified`. `no-cache` forces revalidation, and with no validator, revalidation means a full 200. Every open pays about 140 KB for files that change only on deploy.

Measured fix for HTML and units.json. A prototype ETag in `src/index.js` (FNV hash of the body, 304 on `If-None-Match`, in `prototype.diff`) was run interleaved at 3G, n=5. Warm transfer drops from 311.5 KB to 171.5 KB. index.html and units.json come back as 171 B and 164 B revalidations. Warm first map paint drops from 1,393 ms (1,371 to 1,429) to 919 ms (832 to 999). Cold is unchanged, at 1.74 to 1.82 s.

Two production notes:
- Cloudflare weakens strong ETags (`W/`) when it compresses a response, so compare after stripping `W/`.
- Pass the request into `page()` instead of the prototype's module-level `REQ` variable, which is unsafe across concurrent requests.

Fix for sync. Persist `STORE`, `ATS`, and `LAST` in IndexedDB, render from the cache at once on open, then call `sync?since=LAST`. An idle delta is 51 B (measured, n=3). Expected effect (inferred from bandwidth): warm opens save about 170 KB, which is about 0.85 s on 3G and 0.15 s on 4G. The cached map is also tappable before any network round trip. The payload grows linearly with issues, so this matters more over time.

### 5. Startup fetches run one after another: HTML, then /api/me, then units.json, then sync. Medium.

Numbers (3G, n=5, prototype build so CPU does not mask the network):
- HTML ends at about 830 ms.
- `/api/me` runs from about 850 to 1,020 ms.
- units.json runs from about 1,030 to 1,440 ms.
- `/api/sync` starts only at about 1,730 ms and ends at about 2,730 ms.

On 4G, sync starts at about 940 ms although HTML ended at 158 ms.

Limiter: in `start()`, each step awaits the previous one. Sync only starts after `makeDB()` and the subscriptions run, which come after the units.json parse and the first render.

Fix: start `fetch('/api/me')`, `fetch('units.json')`, and the first `fetch('/api/sync?since=0')` together at the top of the script, then await them in order. Alternatively, add `<link rel=preload>` for units.json and sync. Expected effect (arithmetic): units and sync share the link (204 KB at 200 KB/s, about 1.0 s), starting right after HTML. Sync would end at about 1.9 s instead of 2.73 s on 3G, saving about 0.8 s, and about 0.45 s on 4G.

### 6. renderTotals sorts every job only to count them. Medium (after #1).

Number: after fix #1, an unthrottled render is 198 ms. `renderTotals` takes 143 ms of it, and `jobs()` takes 125 ms, mostly in the sort comparator. That comparator calls `localeCompare(..., {numeric:true})` on every comparison, and it showed 97 ms of self time.

Limiter: `renderTotals` needs `jobs(false).length` only, but `jobs()` builds and sorts the full list.

Fix: add a count-only path, and use one shared `Intl.Collator(undefined,{numeric:true})` wherever sorting is still needed. Expected effect (inferred from the profile, not A/B measured): render drops by about 60%, from about 0.75 s to about 0.3 s per render at 4x.

### 7. renderMap rebuilds all 2,479 cells (320 KB of HTML) on every render, even while hidden. Medium (after #1).

Numbers: `#map` innerHTML is 320,266 characters. With #1 applied, about 41% of profiled time during load is native `(program)` time, which is HTML parse, style, and layout for the map and lists.

Limiter: `render()` always calls `renderMap()` when `view==="map"`. That includes the phone state where a unit is open and the map is hidden (`body.uopen`).

Fix: skip `renderMap` while the map is not visible and mark it dirty for later. Then update only the cells whose unit changed (`data-k`) instead of replacing the whole innerHTML. Expected effect (inferred): taps inside an open unit stop paying for the map at all.

### 8. Server builds the sync body by parsing and re-stringifying every doc. Medium risk, depending on plan.

Numbers (`srvbench.mjs`, node V8 on this host, n=15 after warmup): the current body build takes 10.0 to 14.1 ms median (range 9.5 to 18.5 ms) for 6,379 docs. Splicing the stored JSON text instead takes 2.7 to 3.3 ms, and both outputs are verified byte-identical.

Limiter: `sync.js` runs `JSON.parse(r.data)` per row, then `JSON.stringify` on the whole result, although `data` is already JSON text.

Fix: build the response by string concatenation of `r.data`. Expected effect: about 4x less Worker CPU per cold sync. If the account is on the Workers Free plan (10 ms CPU per request), the full sync is already at that limit, and it grows with every issue (inferred). On a paid plan this is a cost and latency item only.

### 9. Fonts: about 103 KB from a third-party origin, behind a render-blocking stylesheet. Low.

Numbers: cold load fetches 4 woff2 files (102.9 KB with CSS) from fonts.gstatic.com through a stylesheet on fonts.googleapis.com. `display=swap` is set. There is a `preconnect` to googleapis but none to gstatic.

Fix: self-host the 2 or 3 font files actually used, or at least add `<link rel=preconnect href="https://fonts.gstatic.com" crossorigin>`. Expected effect (inferred): it removes 2 cross-origin connection setups on cold 3G, roughly 0.3 to 0.6 s before styled first paint. Not measured, because the font hosts go through this sandbox's proxy.

### 10. Not a problem (measured)

- D1 query plans (EXPLAIN QUERY PLAN):
  - Incremental sync uses `SEARCH docs USING INDEX docs_at (at>?)`.
  - Full sync is `SCAN docs`, 6,379 rows per cold open, which is fine at this size.
  - Both audit queries use `SEARCH audit USING INTEGER PRIMARY KEY`.
  - `authenticate` uses both autoindexes.
  - Only `DELETE FROM sessions WHERE exp < ?` (at login) scans, over a tiny table.
- Audit endpoints: `latest` returns 300 rows in 3.7 KB gzip, 7 to 10 ms. An export page of 5,000 rows is 50 KB gzip, 21 to 30 ms.
- Idle polls (no changes) are 51 B and cause 0 renders (2 polls observed). The 15 s overlap window re-sends at most the last change, which `ATS` dedupes.
- Memory: JS heap after cold load is 13 to 21 MB in the base and 13 to 17 MB in the prototype (n=5 each), and 7.4 MB after the sync tests. This is no concern on a phone.

## Benchmark checklist notes

- Limiter named for each number from a profile or from code that a measured count confirms (#1 profile, #2 render count, #3 naturalWidth and bytes, #4 and #5 resource timing, #6 profile, #8 microbench).
- Both sides ran the same build, the same data copy, and the same throttling. The A/B runs were interleaved.
- Errors: all seed requests returned 2xx. The prototype DOM is identical to the base. Sync emits carried the expected doc counts (6,379 first, 1 to 2 per change).
- Work happened inside the timed regions: `__E` and `__R` confirm the renders ran, the byte counts come from CDP `loadingFinished`, and the 304s were confirmed with curl.
- Inferred, not measured: the expected effects for #2, #5, #6, #7, and #9, and production D1 latency and Workers CPU limits.
