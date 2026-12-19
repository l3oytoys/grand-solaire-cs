# Frontend correctness audit: public/index.html, public/login.html

Goal: find every frontend bug in the Grand Solaire CS app, so the operator can fix them. This slice covers correctness only. Backend, performance and UX taste are out of scope.

## Method

- I copied the repo to `/tmp/claude-0/s/523474919008/scratchpad/audit/fe-repo`, created a scratch local D1 with two users (`admin`, display name `Admin <b>X</b>`; `bob`), and ran `wrangler dev --local --port 8792`. Nothing was edited in `/home/user/grand-solaire-cs`, and `git status` is clean.
- The Playwright repros are in `/tmp/claude-0/s/523474919008/scratchpad/audit/fe-tests/` (`lib.js` holds the shared login helper). They use Chromium with the iPhone 13 descriptor, plus a 1280x900 desktop.
- `t1-smoke.js` walks the four tabs, a unit, the item sheet, every menu sheet, Record step, Edit unit and the press-and-hold menu. It ran on phone/th/dark, phone/en/light, desktop/th/light and desktop/en/dark, and found **no JS errors** on any of the four. The display name `Admin <b>X</b>` is escaped everywhere it appears.
- Line numbers refer to `public/index.html`.

## Findings

### F1. Defects on a repeated item (Bathroom 2, Bedroom 2 …) become "Whole unit" defects. High.
- **Where:** the issues snapshot at line 2223 keeps `i` only if `okI(v.i)`, otherwise it sets -1. `okI` (line 1223) accepts integers and `c…` ids only. Repeated items have ids like `"1~2"` (built by `allItems`, line 806), so every one of them is rewritten to -1.
- **Repro:** `t6-rep-item.js`. Menu > Unit types > Apply sets 2B-A to 2 bathrooms. In unit 537, open "Toilet · Bathroom 2", choose Needs fix, type text, then Save.
  ```
  server issues: [{"i":"1~2","st":"open","t":"basin 2 chipped"}]
  item sheet history count: (0)
  unit history labels: [ 'ทั้งห้อง' ]            <- "Whole unit"
  after Done, server defects: [{"i":"1~2","st":"open"}]   <- marking the item Done does not close it
  Defects tab row: 'ทั้งห้อง ต้องแก้ไข … basin 2 chipped'
  ```
  The Excel "Open defects" sheet shows `537 … 'Whole unit' 'basin 2 chipped'`. `jobs()` also adds a second, phantom job for the same item, because its `has` key uses the rewritten -1.
- **Impact:** a defect on a second bathroom or bedroom drops off its item. "Done" on that item leaves the defect open forever, and the printouts, the Excel file and the contractor sheets record it as a whole-unit defect.
- **Fix:** accept repeated ids in `okI`, for example `/^(\d+|c[0-9a-z]+)(~\d+)?$/` for strings, plus integers.

### F2. Stored XSS through a contractor name added from the UI. High.
- **Where:** `cmBubble` at line 976, `${trName(v.tr||trOf(v.i))}`, is not escaped. Contractor names come from the "➕ Add a contractor…" prompt (`addTrade`, line 774) or from the rename boxes in "Contractor per item". Both allow 30 characters, and the value is saved to `settings/trades` for every user.
- **Repro:** `t3-xss-trade.js`. Item sheet > Needs fix > contractor select > Add a contractor, answer the prompt with `<img src=x onerror=__xss=1>`, then save a note.
  ```
  window.__xss after item sheet re-render: 1
  bubble html: <div class="note"><img src="x" onerror="__xss=1"></div>
  ```
- **Impact:** any signed-in user can run script in every colleague's session. That script can forge or delete evidence records under their names.
- **Fix:** `esc(trName(...))` at line 976. Better, make `trName` return escaped text and audit its callers that use `textContent` or plain text.

### F3. Stored XSS through a category name created from the UI. High.
- **Where:** `trSetSheet` at line 1500, `<h3 …>${P(g)}</h3>`, is not escaped. Category names come from press-and-hold on a category > New category, or Rename category (40 characters, saved to `settings/groups`). On the same line, `data-trun="${k}"` puts `TRSET.hide` entries in unescaped. Those are unvalidated strings (line 2212), but they can only be set through the API. Line 1010/1015 (`addItemSheet`) has the same unescaped `P()`, but nothing renders an `.addIt` button, so that path is dead today.
- **Repro:** `t4-xss-cat.js`. Create the category `<img src=x onerror=__xss2=1>`, move one item into it, then open Menu > Contractor per item.
  ```
  category heading in unit view (escaped there): &lt;img src=x onerror=__xss2=1&gt;
  window.__xss2 after opening Menu > Contractor per item: 1
  ```
- **Impact:** same as F2.
- **Fix:** `esc(P(g))` at lines 1500, 1010 and 1015, and `esc(k)` in `data-trun`.

### F4. Unescaped unit fields: type in the item menu; furniture and size in printouts. Medium.
- **Where:**
  - `ctxItem` at line 1302: `T(\`ไม่มีในแบบ ${byKey[sel].type}\`, …)`.
  - `uInfo` at line 1531: `${u.sqm}` and `🛋 ${u.fu}`, used by the room-checklist print.
  - `printCust` at line 2129/2135: `${u.sqm||"____"}` and `(${u.fu})`.
  - `fxRow`, `issueHTML` and `pRow`: `${v.rnd}`.

  `doPrint` (line 1629) writes the print HTML into the live page, so script runs in the app origin.
- **Repro:** `t5b-xss-type-api.js` writes `unit_meta/u507` with `type` and `fu` set to `<img src onerror=…>`, the same PUT the app makes. The server keeps 30 characters.
  ```
  window.__x3 after item menu: 1
  window.__x4 after Print > room checklist: 1
  ```
  From the UI, the Edit unit type box allows only 20 characters. Even so, `t5-xss-type.js` with `<img src onerror=__x` (20 characters) gets the handler compiled: `pageerror: Invalid regular expression: missing /`. The browser runs the attribute as script, and only the length limit stops a clean payload.
- **Impact:** a crafted value from any signed-in account runs script for whoever opens the item menu or prints.
- **Fix:** wrap every one of these in `esc()`: `esc(byKey[sel].type)`, `esc(u.sqm)`, `esc(u.fu)` in uInfo and printCust, and `esc(v.rnd)`.

### F5. A failed photo upload is dropped silently and the record saves without it. High.
- **Where:** `uploadAll` (line 924) returns only the ids that uploaded and writes the failure into `msg`. The callers then go on and save anyway:
  - `cmSubmit` (line 984) re-renders the sheet with `itemSheet` and shows the "✓ Saved" toast, which wipes the message.
  - `saveCs` (line 2056) calls `closeSheet()`.
  - `unitSubmit` (line 1729) re-renders.
  - `fxF` and `saveQuick` behave the same way.
- **Repro, `t7-photo-fail.js`:** `/api/upload` returns 502, as it does when Telegram fails. Type "crack by window, see photo", attach a photo, save.
  ```
  failure text was on screen at some point: false   (polled every 100 ms for 26 s)
  toast seen: ✓ บันทึกแล้ว
  saved: [{"st":"open","t":"crack by window, see photo","ph":0}]
  ```
- **Repro, `t8-cs-photo-fail.js`:** same failure in Record step > Customer inspection with "buyer signed handover form" and a photo.
  ```
  sheet closed; warn bar: ""
  cs_log saved (locked): [{"s":"cust","t":"buyer signed handover form","ph":0}]
  ```
- **Impact:** the user believes the evidence photo is attached, but it is gone. For `cs_log` the record is add-only, so the photo-less handover entry can never be corrected.
- **Fix:** when `uploadAll` has any failures, stop. Keep the failed files in STASH, show the error, and do not save. Alternatively, return `{ids, failed}` and require an explicit "save without photos".

### F6. After a failed save the thumbnails stay on screen but the photos are gone; retry saves none. High.
- **Where:** `uploadAll` runs `delete STASH[input.id]` (line 925) before anything is saved. On a failed save, the catch blocks re-enable the form, but the thumbnails in the DOM now point at nothing.
- **Repro:** `t9-save-fail-photos.js`. Photo upload succeeds, then the first `PUT /api/doc/issues/*` fails (connection drop).
  ```
  after failed save: msg= บันทึกไม่สำเร็จ | text kept: plaster patch, photo attached | thumbnails: 1
  after retry, saved: [{"st":"note","t":"plaster patch, photo attached","ph":0}]
  ```
- **Impact:** a weak signal on site, which is common, loses the photos, and the screen gives no sign of it.
- **Fix:** delete from STASH only after the doc save succeeds. Keep the uploaded ids on the form, so a retry reuses them instead of uploading again.

### F7. Ghost photo thumbnails: a reopened sheet shows a photo that will not be saved. Medium.
- **Where:** `itemSheet` and `unitSheet` build their HTML, calling `phIn("cmP")` from the old STASH, as the argument to `openSheet`. `openSheet` (line 934) then clears STASH. `closeSheet` never clears it.
- **Repro:** `t13-scrim.js`. Type text and add a photo. Tap the backdrop, reopen the item, type again and save.
  ```
  text after reopening: "" photos: 1
  saved after reopen (thumbnail was showing): [{"st":"note","t":"retyped","ph":0}]
  ```
  The same thing happens when photos are picked in one item's sheet and a different item is opened next: B shows A's photo but saves nothing.
- **Fix:** clear STASH (except `pfP`) in `closeSheet`, or clear it at the start of each sheet builder, before `phIn` runs.

### F8. Backdrop tap, Esc or the phone back gesture discards a half-written record without asking. Medium.
- **Where:** `$("scrim").onclick=closeSheet` (line 1064), the Escape handler (line 1064), and the popstate handler (line 1060). `closeSheet` (line 943) has no dirty check. Its only flush is `adFlush` for the inline editor.
- **Repro:** `t13-scrim.js`: `sheet hidden after backdrop tap: true`, `text after reopening: ""`.
- **Impact:** on a phone, a stray tap above the sheet or a swipe back throws away the typed defect text and photos.
- **Fix:** if `#cmT`, `#csT` or `#edT` holds text, or STASH holds files, ask for confirmation (or keep a per-unit/item draft) before closing.

### F9. Changing the date in "Record step" writes the unit's checklist doc. Medium.
- **Where:** the csSheet date input has `id="csD"` (line 2048). The global change listener at lines 1178-1181 was written for the old CS-check-date field that uses the same id: `if(e.target.id==="csD")save(u,()=>({d:e.target.value}))`.
- **Repro:** `t2-csd.js`. Open Record step, change the date, then close without saving.
  ```
  r2 doc before: none
  r2 doc after cancel: {"d":"2026-12-01","by":"Admin <b>X</b>","at":1796830551741}
  unit footer: อัปเดตล่าสุด: Admin <b>X</b> 9 ธ.ค. 15:35
  ```
- **Impact:** a cancelled step still logs a checklist save in the audit trail. It changes "Last update" to this user, and `buildExport.active()` then lists the unit under "Inspections on <today>" (it reads `live[u.k].at`).
- **Fix:** rename the csSheet input (for example `csDate`) and update `saveCs`. Better, scope the listener to `#unit`.

### F10. Current CS stage follows save order, not "Date it happened". Medium.
- **Where:** cs_log is sorted by `at` (save time) at line 2219. `curStage` (line 2036) takes `.at(-1)`. The form offers a back-dated "Date it happened" field (`csD`, `max=today`).
- **Repro:** `t12-stage.js`. Record "Handed over" dated 8 Dec, then a forgotten "CS inspected" dated 20 Nov.
  ```
  after 'Handed over' on 8 Dec: ส่งมอบ / โอนแล้ว
  after back-dated 'CS inspected' on 20 Nov: CS ตรวจห้อง
  ```
- **Impact:** the unit's stage, the map stage colours, the dashboard "Handed over" and "Sold" counts and the customer checkbox (`custOn`) all revert. The log is add-only, so the only way back is to post another "Handed over" entry.
- **Fix:** sort by `(d, at)`. Alternatively, have `curStage` pick the entry with the latest `d`, using `at` as the tie-break.

### F11. Login page reports "Wrong user ID or password" for server errors. Low.
- **Where:** `login.html` line 47: any non-OK status other than 429 shows the wrong-credentials message.
- **Impact:** during an outage (500/503), staff retry their password and can lock themselves out (429 after repeated attempts).
- **Fix:** show the "Could not connect" or server-error text when `r.status>=500`.

### F12. Excel "Recorded at" uses the Buddhist year even in English exports. Low.
- **Where:** lines 2015 and 2192 call `new Date(...).toLocaleString("th-TH")` regardless of LANG.
- **Repro:** in `t10-xlsx.js` / `export-en.xlsx`, the CS steps row reads `'9/12/2569 15:45:56'`. Both files open in openpyxl.
- **Impact:** English reports show year 2569 next to Gregorian date cells.
- **Fix:** use `loc()`, or better, write a real date/time cell.

### F13. Saved photo file is named after the wrong unit. Low.
- **Where:** `lbFile` (line 1408) names the file `GS-${byKey[sel]?.u}`. From the Defects tab, the By-item view or the dashboard, `sel` is the last unit opened, not the photo's unit.
- **Fix:** use the unit of the issue named in `LB.refs[j]`.

## Unproven

- **Older iPhones may lose all colours.** All colours use CSS `light-dark()` (index.html `:root`, and login.html). Safari supports it only from 17.5, so on iOS 16 or 17.4 and earlier every `var(--ink)`/`--bg` is invalid and the app renders unstyled. I did not run WebKit, and I don't know the device mix.
- **Phantom jobs for legacy "f" status.** `jobs()` (line 1453) treats an item whose status is "f" as an open job without a defect, because `sOf` maps "f" to "x" and only open issues go into `has`. That inflates "open defects", lists the item in Send to contractors, and `markSent` would create a duplicate empty defect. The current UI can't create "fixed" (`fixSheet` is reachable only from the old hidden `issueHTML`), so this needs legacy data to trigger.
- **Drag release outside a category.** If an item is released outside any category, the live-reordered DOM is never re-rendered: `dragEnd` (line 1273) checks `d.mt`, which nothing sets. My headless drag (`t11-drag.js`) did not start a reorder, so this is not reproduced.
- **401 wipes unsaved input.** A 401 from the 15 s poll (session expired, password reset by admin, user disabled) calls `location.reload()` (line 1232) and wipes any half-typed sheet.
- **`by` is stamped by the client** (`by:me`, `fillMe`). A user can write any name into `by`/`fb`/`cb`. The audit table's `who` is server-side, so this is for the backend auditor to confirm.
- **Dead code with latent crashes.** `data-no` handler → `showForm` → `$("formBox")` is null (line 1112). `submitIssue` disables the first `<button>`, which is a photo-remove button when photos are attached. `summary()` calls `v.t.replace` without a guard. Nothing renders these paths today.
- **`nameOf` maps every `u_…` id to the literal "ae"** (line 827). This looks like a leftover from the pre-login era, and any old record keyed by uid shows "ae". The intent is unknown.
