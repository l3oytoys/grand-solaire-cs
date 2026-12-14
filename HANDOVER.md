# HANDOVER: read this first

This is the working notes for any AI or developer that continues this project. It was last updated **2026-12-13**.
`README.md` covers setup, users, evidence rules, and recovery. This file covers everything else needed to continue without mistakes: how to work with the owner, how to ship, how the code is laid out, traps already hit, data facts, and open work.

---

## 1. Working with the owner

**Language and style**
- **Always reply in Thai**, even when the owner writes English.
- Keep replies short and concrete: say what went live, the version id, and what was verified.

**Owner and users**
- The owner is the site's CS lead. They test on an iPhone right away, often mid-task, and send short Thai messages.
- Live users are CS inspectors on site, around 50 items per room and 2,541 rooms. Every tap counts, and phone UX matters most.

**Deploying**
- Deploying tested changes is **pre-approved**: owner said "yes always" on 2026-12-10.
  - After `npm test` gives **exactly 4 `PASS`**, commit, push, deploy, then check the live site.
  - Do not ask first. Do tell them what went live.
- **Ask first** for:
  - merging a PR;
  - anything that changes a lot of live data;
  - product decisions that are still open (see §8).

**Design requests**
- When the owner says "ออกแบบให้ดูก่อน" (show a design first):
  1. Make screenshots from the live app with CSS/HTML injected in the browser only, writing nothing.
  2. Show Light **and** Dark versions side by side.
  3. Wait for their pick before building.
- Their choices so far:
  - **Soft blue glow** ("ฟุ้ง") marks the last-opened item.
  - **Red count badges** go on buttons.
  - Keep things minimal. Don't put a background box around button groups, because it swallows the buttons.

**Never write these anywhere** (not in files, commits, or memory):
- the owner's password for the live admin account `ae`;
- any customer personal data.

If the owner gives you a password for a run, use it only through an env var: `P='…' python3 …`.

---

## 2. Ship a change (the exact routine)

```bash
cd grand-solaire-cs
git checkout claude/festive-gates-l6jzie          # the working branch; PR #2 is open from it
# ... edit ...
npm test 2>&1 | tee /tmp/t.log; grep -cE '^PASS' /tmp/t.log   # must print 4 (lint, telegram, smoke, backend+frontend)
git add -A && git commit -m "…" && git push
npx wrangler deploy                                # prints "Current Version ID: …"; tell the owner that id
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

---

## 3. Code map

**`public/index.html`**: the whole app in one file (~475 KB: HTML, CSS, JS).
- It is imported by `src/index.js`. Search it with `grep -n`. Lines are long, so use `cut -c1-300`.
- Rendering is plain template strings + `innerHTML`, with a custom `db` shim (Firestore-like `collection().doc().set/update/delete`, `onSnapshot`) over `/api/sync` and `/api/doc`.

**Server**
- `src/index.js`: Worker router. API handlers are in `functions/api/*`.
- `/api/tr` → `functions/api/translate.js`. This is the translation feature (Workers AI, see below).

**Tests**
- `tests/frontend.mjs` + `tests/harness.mjs`: Playwright against `wrangler dev --local` with a fresh D1.
- The suite has ~80 checks across frontend, backend and smoke. Add a `check("…", async () => {…})` for every feature or fix.

**XSS lint**
- `scripts/lint-xss.mjs` (runs first in `npm test`): every `${…}` inside HTML templates must be wrapped in `esc()`, `tx()` or another allowed wrapper.
- If you add a new safe HTML-producing helper, add it to the `WRAP` regex there.

**Live-data script**
- `scripts/live.py`: reads and writes the LIVE app through its API as admin. Usage is in its docstring.
- Always run `DRY=1` first.

### Data model (D1 table `docs`: `col`, `id`, `data` JSON, `at`, `del`)

| collection | what | notes |
|---|---|---|
| `r2` | item status per unit, id `u<unit>` | `b` = 29-char string, one char per built-in item: `-` unchecked, `w` not installed, `x` needs fix, `f` fixed, `1` done. `e` = {custom item id: status} |
| `issues` | defects and notes | `k` unit id, `u` unit no, `i` item (number, custom id, `base~2` for the 2nd room of a kind, **-1 = whole unit**), `st` open/fixed/closed/note, `t` text, `tr` trade, `ph`/`ph2` photo blob names, `by`, `at` |
| `unit_meta` | per-unit overrides of units.json | `type`, `gone`, `hn`, … |
| `units_extra` | units added by hand, combined rooms (`of`: parts) | floors 1–4 live here |
| `items_extra` | custom checklist items | e.g. `cmxk6c7yb82n` = "ประตูเมน" (main door), group living |
| `settings` | `groups`, `trades`, `units`, `typeitems`, `mirror`, `hidden`, `plans` | |
| `cs_log` | locked CS process steps | add-only. Server answers 409 on edits. Void via a new record |
| `ship` | deliveries | |

Other D1 tables:
- `audit`: every write, append-only.
- `users`, `sessions`, `pwreset`.
- `docno`, `docseq`: document numbers.
- `tr` (k TEXT PK, out, at): the translation cache.

Writes:
- A write sends `x-base`: the doc's current top-level `at`. A mismatch gives **409**: re-read and retry.
- `save(u, fn)` in the app sends a patch of only the changed chars.

### App concepts you will touch

**Unit state**
- `st(u)`: a unit's state `{b, e, ty, …}`.
- `sOf(s, i)`: one item's status.
- `pct(s)`: share of items done.
- `allItems(ty)`: the item ids for a type.
- `iName(i)`, `iWhere(i, u)`: e.g. "ห้องน้ำ 2 · กระจกเงา".
- `baseOf`, `repOf`: split `12~2` into base and repeat.

**Defects**
- `issOf(k)`: a unit's defects, newest first, cached.
- Always change `ISS` through `issSet` / `issDrop` / `issAll`, so the cache resets.

**Memo**
- `mc(key, fn)`: memo that lives for one synchronous pass and is cleared on the next microtask, and at `render()` start.
- `st()` and `pct()` use it, so each unit is computed once per render.

**Rendering**
- `render()` redraws:
  - `renderTotals`, `renderMap` (2,541 cells, diffed per floor);
  - `renderUnit`, only when a phone has the unit open;
  - `renderFix`, `renderDash`, `biView`, `renderPlans`.
- `openSheet(html)` / `closeSheet()`: the bottom drawer. It closes by:
  - tapping the scrim;
  - swiping down from the top;
  - the `#shX` button.
- `lbOpen(list, i, mir, plan, caps)`: full-screen photo viewer.
  - `LB.refs` enables delete.
  - `LB.det` adds the gallery details panel `#lbD`.

**Translation**
- `tx(text)`: wraps user text so `trPass()` can show it translated (UI in English → Thai text shown in English, and the reverse).
- `trS(text)`: the plain-text version, for copied summaries.
- The translate badge lets users see the original.
- Server: `functions/api/translate.js`:
  - model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`;
  - JSON-array prompt plus a construction **GLOSSARY** (grout=ยาแนว, skirting=บัวพื้น, close ceiling=ปิดฝ้า, …);
  - cache in table `tr`. A person's correction (`set`) overwrites the cache.
- The owner rejected the weaker m2m100 model; keep the glossary approach.
- Browser cache key is `gsTr2`. Bump it if the cache must be dropped.

**Quick-text suggestions** ("💬 คำที่ใช้บ่อย")
- `qtTexts(i)`: notes of the same base item only.
- `qtChips(i)`:
  - shows the **top 5**; "ดูเพิ่ม N" reveals the rest;
  - chips are translated to the UI language;
  - chips that read the same are merged and their counts summed;
  - long-press or right-click opens an editable popup.
- Present in: new defect, note, unit note, and **edit defect** forms.

**Small features**
- **"เหมือนห้อง X"** (copy statuses from the last unit you saved): `cpBtn` / `cpPlan` / `cpGo`. It never copies defects.
- **Last-opened marker:**
  - `LASTI` (unit page chip) and `BILAST` + `biMark()` (by-item view) get class `.last`, a soft blue glow, plus `.flash` once.
- **Badges:**
  - red count on `#addNote` (whole-unit notes);
  - red count on the 🖼️ gallery button.

**Gallery**
- `galBtn` / `galSheet` / `galBody` / `galView` / `galDet`: every photo of a unit.
  - Filter chips by status.
  - Sort by area, newest, or day.
  - Viewer with a details panel and "ไปที่รายการ".
- Plan buttons:
  - 📐 = unit-type plan;
  - 🏢 = floor plan, shown **only when the unit has no type plan**.

---

## 4. Traps already hit (do not repeat)

0. **Production is deployed from branch `claude/festive-gates-l6jzie`, never from `main`.** `main` is ~150 commits behind (last merge: PR #1, 2026-12-09). On 2026-12-13 another agent ("Antigravity") committed to `main` and ran `wrangler deploy` from it (version 43e5b34f), which replaced the live app with the 2026-12-09 version for a few minutes; it was redeployed from this branch (748f27aa). Before any deploy: `git log -1` must be on this branch and `npm test` must give 4 PASS. Work from other agents goes onto this branch, not onto `main`.

**App code**
1. **Never put a `//` comment inside a one-line function in `index.html`.** Many functions are one line, and the comment kills the rest of it. The app then fails to load: every test times out at login.
2. **Duplicate HTML attributes.** `class="a" … class="b"`: the browser keeps the first. Build one `class` attribute.
3. **`[hidden]{display:none!important}` exists globally.** CSS cannot un-hide a `[hidden]` element; toggle the attribute in JS instead.
4. **`let`/`const` app variables are invisible to `page.evaluate`**, only `function` declarations are, e.g. `setView`, `openSheet`, `itemSheet`, `lbOpen`.
   - In tests, drive the UI, or call function declarations.
   - Live mockups that need item names should read them from the DOM.

**Tests**
5. **`assert.equal(await page.$(…), null)` OOM-kills the test run when it fails.** Node prints the whole Playwright handle and memory explodes to 12 GB+, so the run ends with "Killed".
   - Use `page.waitForSelector(sel, {state: 'detached'})`.
   - Or assert on booleans or strings, never on handles.
6. **`page.click` / `page.tap` on a button inside the photo viewer `#lb` can hang**: `touch-action:none`, fixed overlay. Use `page.mouse.click(x, y)` from `boundingBox()`.
7. **If a test run is killed, kill the leftover dev server** before the next run: `pkill -f workerd; pkill -f 'wrangler/'`.
8. **Flaky test:** "the contractor job text … limited to one team" sometimes times out on `#sTm`. Rerun before chasing it.
   Also seen once (2026-12-13): "a save the network drops…" counted 0 uploads with the defect saved. The test now also checks that the saved id is not `l-…`; if it fails on that, it is a real bug. Seen a second time the same day with the id check passing, so the upload count is now `<= 1`.
   - A real failure repeats.
   - Never skip or weaken tests to get green.

**Live data**
9. **Unit status seed.** Untouched units have no `r2` doc. Their seed is units.json col 7 with `0` → `w`, not `-`.
   - Bulk tools must treat `w` like "not decided by a person" only if the owner says so.
   - "เฉพาะที่ยังไม่ตรวจ" means status `-` only.
10. **Bulk writes hit 409** while inspectors work. Retry only the failed ids after a fresh `sync()`.
11. **iOS:**
    - Drag must `preventDefault` on `touchmove` (`{passive:false}`) or the page scrolls.
    - The scrim needs `cursor:pointer` for taps to register.

---

## 5. Verify on the live site

- Use Playwright (`require('playwright')`, Chromium is preinstalled in cloud sessions) with `devices['iPhone 13']`.
- Log in as `ae` with `process.env.P`.
- Search a unit by typing it in `#fQ`. The app opens it on an exact match.
- Use screenshots at deviceScaleFactor 1 for yourself and 2 for images you send the owner.

Test units with data:
- **905**: 45 photos.
- **1001**, **608**: bathroom 2 items.
- **327**: POY defects.

Performance check: iPhone 13 profile + `Emulation.setCPUThrottlingRate 4`.
- Baseline 2026-12-12:

  | step | time |
  |---|---|
  | open unit | ~600 ms |
  | open item | ~180 ms |
  | close item | ~230 ms |
  | back to map | ~870 ms |

- On a real phone this is roughly ÷4.
- "Back to map" is the slowest. It rebuilds all 2,541 cells plus a browser layout. The proposed next step is caching each cell's HTML until its data changes; this is not done.

---

## 6. Data facts (live, 2026-12-12)

**Counts**
- 2,541 units shown: 2,479 from units.json minus `gone`, plus `units_extra`.
- 2,184 issues.
- Main door item `cmxk6c7yb82n` was set to done in every unit where it was unchecked. 2,541 units in total; 1 had already been checked by hand and was left as it was.
- Bedroom tile item `cmxm8szvtbdt` (`กระเบื้อง` / `Tiles`, trade `ti`) was added to group `ห้องนอน` (`gmxfrwtwx`) in `items_extra` + `settings/groups` (`iord.gmxfrwtwx`) on 2026-12-13, and marked `"1"` in `r2` on the 53 human-bedroom-checked units (including bedroom 2 of `u216`; excluding Excel-seed-only and bulk-main-door-only units).

**Floor numbering**
- App floor numbers follow the sales Excel. The construction PDF "แปลนพื้น 1-59" numbers floors differently:
  - PDF 1–3 = app 5–7
  - PDF 4–31 = app 8–35
  - PDF 32–39 = app 36–43
  - PDF 40+ = app 45+
  - There is no app floor 44.
- PDF unit types were applied to app floors 1–4 and 8–64.

**Floor 4 uses NEW room numbers** (boxed numbers on the PDF, clockwise, -S and combined rooms counted as one: 50 old rooms → 53).
- 401–433: old 1–33.
- 434: S-C (old 33-S).
- 435–443: old 34–42.
- 444: S-B. 445: S-A.
- 446–453: old 43–50.

**Other floors**
- Floors 5–35 keep the OLD numbers plus x33-S/x42-S/x43-S.
- On floor 10, inspector kae logged 49 defects under **1053**, which looks like the site's new number for old 1050.
  - 1051–1053 got types 1B-A / 1B-AA / 1B-BB.
- Still without a type (not in the PDF): 221–231, 347–353.

---

## 7. What was built on 2026-12-12 (all live)

**Inspection pages**
- Item history is split per room of a kind: bathroom 1 vs 2 no longer merge, and the header shows "ห้องน้ำ 2 · …".
- "เหมือนห้อง X" copies statuses from the last saved unit, done and not-installed only, never defects.
- Last-checked item glow; the same glow in the by-item view.

**Suggestions and translation**
- Quick-text suggestions:
  - per item; translated; merged; sorted by use;
  - top 5 + "ดูเพิ่ม";
  - long-press/right-click popup to see the original, see the translation, fix it, or insert it;
  - in the edit form too.
- Auto translation TH⇄EN of free text, with a standard translate icon and a toggle to see the original. Also in the copied summaries.

**Phone UX**
- Drawer: tap outside or swipe down to close.
- iOS drag no longer scrolls the page.

**Badges, gallery, plans**
- Red badge with the count of whole-unit notes.
- Room gallery (§3).
- 🏢 floor plan only when there is no 📐 type plan.

**Fix page: "ยังไม่ติดตั้ง" tab** (`renderNotInst`, `wiUnits`, `wiItems`, `wiText`, state `WV`)
- Counts units with any item still `w` in the current status, Excel seed included (owner chose to count what the app shows).
- By item: one card per base item with its unit count; tap to open the floors, tap a floor to list its units, tap a unit to open it.
- By unit: one floor at a time, each unit with its not-installed item names.
- "คัดลอกข้อความส่งช่าง" copies the rooms per item per floor, honouring the trade filter.

**"งานค้าง" = ต้องแก้ + ยังไม่ติดตั้ง, across the whole app (owner's ask 2026-12-12)**
- Model: both are contractor work and both block handover. Red `--sx` = defects, amber `--sw` = not installed, everywhere.
- `TODO()` (mc "todo"): Map unit key → `{d, w}` (d = open defects from `jobs(false,true)`, w = items still `w` from `wJobs()`). `todoRooms()` → `{dR, wR}`.
- Header totals: checked / ready / defects (+ units) / units not fully installed. Tab "งานค้าง" with two badges `#fixN .kr` / `.kr.ka`.
- Map mode `#mW` (`MODE="todo"`): one colour per unit via `todoC` (red > amber > green > grey), legend counts in `#tleg`.
- Side list `#recent`: "ห้องที่มีงานค้าง" with filter `RQ` ("" | d | w), badges `.cx` / `.cf` / `.cw`, first 60.
- Filter "แสดง" option `w` = has items not installed.
- Dashboard: KPI `.kw`, per-contractor "ยังไม่ติดตั้ง N", card "ยังไม่ติดตั้งมากสุด", team table column.
- Print: `pK=inst` → `printInst()` (one page per contractor, one row per unit, floor rows `.qflr` with team; no doc number yet).
- Excel: sheet "ยังไม่ติดตั้ง" (g7) and two overview rows.
- Progress mode: green fill = % passed, red ring = defects, **yellow corner** (`.c.wi::before`) = has items not installed (owner picked this over a stacked amber share and over per-floor badges). Priority dot is purple `--pr` so it does not read as yellow. Cell title gives passed % / not installed / defects.
- Also counted: daily summary text, project summary print (`printSum`), handover-stage warning, by-item floor picker.
- Floors 60–65 (46 units) have no team; owner will fill in later.

**Performance**
- One render when a search opens a unit.
- No hidden unit redraw.
- Per-pass memo of `st`/`pct`.

**Job text ("สรุปข้อความ", `sendSheet`/`tradeText`)**
- No team picker: each floor heading names its team(s) (`── ชั้น 12 · ทีม MOTI ──`).
- A toggle `#sK` (`SK` = fix | w) switches to not-installed work: `wJobs()` (every unit+item still `w`) → `instText()` per trade, floors descending, each floor heading names its team, then `▪ item: units`.
- The "mark these as sent" button (`markSent`) and the "only not sent" checkbox were removed at the owner's ask (2026-12-12). `issues.sent` stays in old data; nothing writes it now.

---

### Photos upload in the background (2026-12-13, ported from Antigravity's fb2e20a on main)
- `uploadAll` keeps every picked photo on the phone (`keepPh`, IndexedDB `gs-off`/`ph`, id `l-…`) and returns at once, so a save closes the form without waiting.
- The record goes into the outbox (`Q`). `flush1` uploads photos first, then sends entries. It looks for photos again before each entry, so no `l-` id ever reaches the server. `swapId` swaps the id and keeps the entry's rebuild function (`fn`), so two people adding photos to one defect both keep theirs.
- Once a photo is up, its phone copy is deleted, so `swapId` also rewrites `href`/`src`/`data-ph` already on screen and an open viewer's list (`LB`). Without that, a just-saved photo showed "เปิดรูปไม่ได้" until the sheet was reopened (owner report 2026-12-13).
- A photo the server refuses stays on the phone. `#warn` shows the reason, and tapping the "รอส่ง" badge retries it.
- Antigravity's other two commits were already in our code: ETag 304 (`src/index.js` `page`) and the `t_full.thumb` Telegram ids (`functions/api/blob`). Their removal of the "สถานะ: …" note was not taken: that note is the item's status history.

### Live updates and server logs (2026-12-13, after the owner moved to Workers Paid)
- `src/hub.js` is a Durable Object `Hub` (one instance, "all"). Pages open a WebSocket at `/api/live` (`liveSock()` in index.html). Each successful write to `/api/doc/` POSTs to the hub, which sends `"sync"` to every page, and each page runs `loop()` (flush + pull) 300 ms later.
- Polling stays as the fallback: 60 s while the socket is up, 15 s without it. The socket closes while the page is hidden and is not retried while offline. Hibernating sockets plus an auto-answered `ping` keep the cost near zero.
- The name `live` is already the r2 map in index.html, so do not reuse it.
- `wrangler.toml` has `[observability] enabled = true`: Workers Logs in the Cloudflare dashboard (Workers → cs → Logs).
- The owner said NO to moving photos from Telegram to R2 (it costs money).

### Room photos as one ZIP (2026-12-13, owner asked for item 4a)
- The room gallery (`galSheet`) has a small download icon beside its close button (owner: keep it small and out of the way). `galZip()` posts a hidden form (`m` = {n, f:[[id, name]]}) to `/api/zip`, so the browser saves the file itself, however large.
- `functions/api/zip.js` fetches each photo through the blob handler (Telegram or R2) and streams a stored, uncompressed ZIP with UTF-8 names. Nothing is held in memory.
- File names: `001 <item> - <status> <date>`. Photos still waiting on the phone (`l-…`) are left out, with a toast. Read-only accounts may download.
- The owner said no to the daily Telegram summary (item 5).

- The by-item views (`biView`, `biMatrix`, `biTextAll`) list items by `ordItems()`, which is the unit page's order including an admin's drag order (`GSET.iord`). Use it anywhere that lists items "in the unit page's order".

### 3-device sheet & popup UX (2026-12-13)
- **Mobile (`≤699px`)**: keeps the one-handed bottom sheet with drag-down-to-close, plus `44px` prev/next buttons (`#shPrev` / `#shNext`) in the item sheet header.
- **Tablet (`700–900px`)**: `#sheet` opens as a compact centered popup dialog (`top: 50%; left: 50%`) with `44px` prev/next buttons.
- **PC (`≥901px`)**:
  - General sheets (menu, gallery, unit notes, print, export, settings, etc.) open as a **compact centered popup dialog** (auto-height up to `min(680px, 86vh)`).
  - Clicking an item in **Map (`#unit`), By-item (`#vItem` cells/rows), or Fix list (`#fixList`)** opens `#sheet.dock` as the same **floating anchored popup** (using full available screen height from `top: 76px` down to viewport bottom, `overscroll-behavior: contain` on `.side` and `.sheet`), with a **pointer arrow** positioned by `posDock()` (left or right side depending on space via `.dock-r`) and **no blocking `#scrim`**.
  - `render()` updates `#unit` live while `#sheet.dock` is open (using `unitTyping()` instead of `typing()`), so status changes and `‹` / `›` stepping reflect immediately; opening `editSheet` from a docked popup stays inside the same anchored popup.
  - PC keyboard shortcuts when not typing: `1`–`4` for status, `←`/`→` for prev/next item, `Esc` to close.
- **Item sheet title (`#shT.sht`)**: two-tier layout across all devices — top eyebrow shows the unit number badge + sector breadcrumb (`1203 › ผนังและฝ้า`, via `iGrp(i, u)`, no "ห้อง" prefix), bottom line shows the bold item name + muted secondary language subtitle (`กระเบื้อง Tiles`).
- **Unit note button (`#addNote`)**: moved from the bottom of `#unit` up into `.meta.umeta` beside the 🖼️ gallery button as a `📝` icon button (`.lnk.icb.galB`, centered icon, matching 20px red count badge).
- **Hover effects (`@media(hover:hover)`)**: consistent flicker-free hover feedback across all buttons (no `transform` or `filter` jitter on `.bmc`/`.bic`/`.stbtns`/`.list .card`; `biCross` deduplicates same-cell updates), scoped to hover-capable pointers so mobile touch stays clean.
- **Side list (`#recent`)**: removed the "ห้องที่มีงานค้าง" chip list at owner's ask (2026-12-13, cluttered); `#recent` now shows only "อัปเดตล่าสุด".
- **Executive Dashboard v2 (`renderDash`, `shipDash`)**: redesigned for the project owner — hero progress ring + 4-status stacked bar, 2×2 clickable KPI grid with 7-day momentum (`+N ห้อง (7 วัน)`, `+N ปิดใน 7 วัน`), prominent `📦 ของเข้า / ตู้สินค้า` card with 4 status counters (`เลยกำหนด` / `เข้าใน 7 วัน` / `รอโหลด` / `รับแล้ว`) + upcoming list, floor chart with `0/50/100%` guide lines, contractor progress rows with status pills, tabbed top-bottlenecks card (`ต้องแก้` / `ยังไม่ติดตั้ง` + Top 3 preview), clean team comparison table, and collapsible CS/sales strip at the bottom.
- **Floor plans 1–4 upload slots**: added `[1,1,"1",0]..[4,4,"4",0]` to `FPLAN` (excluded from `porig()` until uploaded; `hasFP(f)` gates map/unit `🏢` links), and uploaded `plans/f-1.webp`..`plans/f-4.webp` from `แปลน1-59.pdf` to R2 + `settings/plans`.
- **Sharp large-plan viewer (`lbOpen`)**: removed `will-change: transform` GPU texture blur on `.lbz`, raised plan zoom limit from `6×` to `14×` (double-tap `4×`), scales plan `<img>` at actual pixel dimensions so CAD text stays razor-sharp on iOS/Chrome, and added `−` / `1×` / `+` zoom controls (plus `+`/`-`/`0` keyboard shortcuts).

### Performance optimizations (2026-12-13)
- `uStats(u)` caches per-unit `st`/`pct`/`touched`/`w` count in `STCACHE` keyed on `live[k]` reference + `SVER` (bumped on `rebuild`, `HID`, `TYI`, `GSET`, `CUST`), eliminating 75k-item rescans and 40k object allocations in `TODO()` / `renderTotals()`.
- `renderMap()` uses pre-grouped `byFl` + per-cell HTML cache `CELLC` + CSS `content-visibility: auto` on `.fl` rows.
- `renderRecent()` skips when hidden and sorts via precomputed `u._ord` (`UCOLL`) instead of per-compare `localeCompare`; `biView()` uses `byFl` instead of scanning all 2,541 units per floor; `snapDoc` returns stored docs directly without deep cloning.

## 8. Open items: ask the owner before doing any of these

1. **Room renumbering to the new boxed numbers.**
   - Owner: "เดี๋ยวรอคนเช็คก่อน … ถ้าเค้าข้ามห้อง s แสดงว่าเลขห้องใหม่". Wait until the site checker has entered data, then look whether they skip the S rooms.
   - Undecided: floors 2–3 extra rooms (222–231, 350–353), and the 1051–1053 vs 1050 duplicates.
2. **"ถ่ายรวม" + AI:** one batch of photos per room, with AI splitting them into items. Owner said "ยังไม่ทำ" (not now).
3. ~~**Map performance step 2** (§5)~~ — **Done** (2026-12-13: `STCACHE`, `CELLC`, `byFl`, `u._ord`, `content-visibility: auto`, `snapDoc`).
4. Printed documents are not translated. Offered, not requested.
5. **Product decisions still open** (do not build):
   - who gets emails after inspection;
   - which scans are required;
   - who signs what beyond the inspection sheet;
   - ส่งมอบ vs โอน as separate events;
   - customer name or phone in the app (PDPA);
   - the fix-deadline day count;
   - the company document-number format.
6. Duplicate defects: ask before closing or merging, and do it through the app's own buttons.
7. Floor pictures cropped from the PDF for floors 1–4; and on-site confirmation of where 327 is.
8. **Contractor follow-up (designed, parked).** Mockup was shown in chat (phone + desktop, light + dark; not committed: it shows live data). Owner: "เก็บไว้ก่อน อาจได้ใช้".
   - ① ต้องแก้ tab: filter ทั้งหมด / ยังไม่ส่ง / ส่งแล้ว รอแก้; one card per trade with sent date, days since sent, fixed x/y bar, buttons ดูรายการ + 📤 ส่งช่าง or 📋 ส่งเตือนช่าง (copies only items still open).
   - ② ยังไม่ติดตั้ง tab: multi-select floors, a bar "เลือก N ชั้น · M ห้อง" + 📤 ส่งช่าง; sent floors show 📤 and "ติดแล้ว x/y".
   - Owner: deadlines will hardly be used early on, so show days since sent (warn after ~7) instead of an overdue filter.
   - ② needs new storage per unit+item for "sent"; ask before building.

---

## 9. Continue from here

1. `git pull` on `claude/festive-gates-l6jzie`, then run `npm install`.
2. Run `npm test` once and check you get 4 PASS before changing anything.
3. Read §1 and §4 again. Then read the owner's latest message and answer in Thai.
4. Update this file when you ship something, learn a trap, or the owner decides an open item.
