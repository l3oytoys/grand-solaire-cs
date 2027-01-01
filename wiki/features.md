# Features built (history)

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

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
- Room gallery ([code-map](code-map.md)).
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
- Print: `pK=sum` is the progress report in the crew web's formal format (owner 2027-01-01 "มีพิมพ์ของช่าง … ของ cs ยังไม่มี … cs plain เกินไป"). `repPages(team, RPT)` gives the pages;
  the same HTML is the preview (`.rpv`, `repDraw`) and the print (`fitRep`). Parts: overview and jobs, teams/contractors/floors, jobs × floors, list of open defects (off at first:
  about 5,000 live), signatures. "พิมพ์สรุป" on the summary opens it with the team picked there. Old numbers kept: units, checked, all done, open, overdue, closed, not fully installed.
  The other papers got the same gold line and warm heads; the floor table names its floor in the head row, so every sheet does.
- Print: `pK=inst` → `printInst()` (one page per contractor, one row per unit, floor rows `.qflr` with team; no doc number yet).
- Excel: sheet "ยังไม่ติดตั้ง" (g7) and two overview rows.
- Progress mode: green fill = % passed, red ring = defects, **yellow corner** (`.c.wi::before`) = has items not installed (owner picked this over a stacked amber share and over per-floor badges). Priority dot is purple `--pr` so it does not read as yellow. Cell title gives passed % / not installed / defects.
- Also counted: daily summary text, project progress report (`repPages`), handover-stage warning, by-item floor picker.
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

### Performance optimizations (2026-12-13)
- `uStats(u)` caches per-unit `st`/`pct`/`touched`/`w` count in `STCACHE` keyed on `live[k]` reference + `SVER` (bumped on `rebuild`, `HID`, `TYI`, `GSET`, `CUST`), eliminating 75k-item rescans and 40k object allocations in `TODO()` / `renderTotals()`.
- `renderMap()` uses pre-grouped `byFl`; since 2026-12-22 only one floor's units are drawn (see [ui-audit](ui-audit.md)).
- `renderRecent()` skips when hidden and sorts via precomputed `u._ord` (`UCOLL`) instead of per-compare `localeCompare`; `biView()` uses `byFl` instead of scanning all 2,541 units per floor; `snapDoc` returns stored docs directly without deep cloning.

### Unit page tidy-up (2026-12-19, admins first)
- Status counts (`.cnt`) are filter buttons for admins (`data-cf`, `UF`); empty categories hide only while a filter is on.
- CS step under the unit number (`csHead`), step box in a popup (`csPop`/`csPopSync`): owner picked mockup C over A (one slim row) and B (box at the bottom).

- 2026-12-22 **CS search everything** (owner picked B): the magnifier `#srch` in the header opens `searchSheet` from any tab. It finds units (number, house number, type, team), items and areas, notes, and people; every word typed must match. `srIndex` is read once per opening. A note opens its item with ‹ back to the results; an item opens รายการ; a person lists their notes. `#fQ` is unchanged. `shBack` now keeps the sheet it returns to in the history, so ‹ works again on the second step.

- By item, design B (owner's pick 2026-12-25): no header row of unit numbers; each cell carries its number. Four count tiles filter by fading the other cells (no redraw). The item popup opened from the table shows the unit number as a button that opens the unit.
