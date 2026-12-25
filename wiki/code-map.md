# Code map, data model, app concepts

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

**`public/`**: one file per app, plain HTML, CSS and JS, no build step.
- `index.html`: CS (~850 KB). `crew.html`: contractor web app (~355 KB), served at the contractor address by `crew-site/`. `liff.html`: the older LINE version, still served.
- `profile.txt`: avatars, own photo and shared page helpers, injected into the pages by `src/index.js`. `sw.txt`: service worker.

**`public/index.html`** (CS)
- It is imported by `src/index.js`. Search it with `grep -n`. Lines are long, so use `cut -c1-300`.
- Rendering is plain template strings + `innerHTML`, with a custom `db` shim (Firestore-like `collection().doc().set/update/delete`, `onSnapshot`) over `/api/sync` and `/api/doc`.

**Server**
- `src/index.js`: Worker router. API handlers are in `functions/api/*`. Contractors: `crew.js` (data, saves), `crew-web.js` (accounts, login), `crewtg.js` (Telegram). Photo answers: `airead.js`.
- `/api/tr` → `functions/api/translate.js`. This is the translation feature (Workers AI, see below).

**Tests**
- `tests/frontend.mjs` + `tests/harness.mjs`: Playwright against `wrangler dev --local` with a fresh D1.
- The suite has ~140 checks across frontend, backend and smoke. Add a `check("…", async () => {…})` for every feature or fix.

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
| `crew` | contractor people (`n` name, `tm` team); logins are in the table `crew_accounts`; teams are `settings/crews` | |
| `airead` | answers read from photos, per unit, waiting for a person | |
| `cs_log` | locked CS process steps | add-only. Server answers 409 on edits. Void via a new record |
| `ship` | deliveries | |

`inbox` docs (photo inbox): `k` unit key or `__pending__`, `u`, `f`, `ph`, `at` (EXIF time), `pGrp`, `pRaw` (number read by AI), `door`, `aiDone`. See [photo-inbox](photo-inbox.md).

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
  - `renderTotals`, `renderMap` (floor list + unit cards of one floor, `mPatch` replaces only changed children);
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
- **"เหมือนห้อง X"** (copy statuses from the last unit you saved): `cpBtn` / `cpPlan` / `cpGo`. It never copies defects. Offered only while the unit still has an item nobody checked (owner 2026-12-23, room 108: "มันตรวจครบแล้วนะ").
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
