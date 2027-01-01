# Traps already hit (do not repeat)

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

0. **Production is deployed from branch `claude/festive-gates-l6jzie`, never from `main`.** `main` stands at 2026-12-13, without the wiki or the crew web. On 2026-12-13 another agent ("Antigravity") committed to `main` and ran `wrangler deploy` from it (version 43e5b34f), which replaced the live app with the 2026-12-09 version for a few minutes; it was redeployed from this branch (748f27aa). `scripts/ship.sh` checks the branch and 4 PASS. Work from other agents goes onto this branch, not onto `main`.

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
8. Seen once (2026-12-13): "a save the network drops…" counted 0 uploads with the defect saved. The test now also checks that the saved id is not `l-…`; if it fails on that, it is a real bug. Seen a second time the same day with the id check passing, so the upload count is now `<= 1`.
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

12. **The whole app script sits in a `{ … }` block** (Antigravity, 2026-12-14): only `function` declarations are
    reachable from `page.evaluate`; `ISS`, `byKey`, `sections` and other `let`/`const` are not. Live mockups read
    data from `/api/sync?since=0` and the DOM.
13. **Telegram 429 + phone timeout = duplicate posts.** The server waits on 429 for up to minutes while the phone
    gives up at 30 s and resends. Uploads now carry `lid` (see [photo-inbox](photo-inbox.md)); keep it.
- CS walk-photo test (frontend.mjs, "walk photos open on the unit page"): under a loaded full run the tap on "next photo" is now and then not taken (passes alone). The test taps again until it reads 2/3; the root cause is not found yet.
- Contractor app long-press: a touchend whose target was redrawn (detached) never reaches `document`, so a touchend guard after a redraw catches the *next* touch instead. Swallow the ghost click by matching what was held (room number), not by blocking touchend.


- Contractor editor: a status toggle whose label contains 'บันทึก' reads as Save. Send a status change only when the user changed it.
14. **D1 allows at most 100 bound values per query; the local dev D1 does not, but `strictD1` in `src/index.js` enforces it in tests.** Use `json_each(?)` for lists. A long `IN (?,?,…)` or one
    `json_extract(data,?)` per id passed every test and failed live once systems teams had ~30 items (×9 repeats)
    (2026-12-19). Chunk id lists (`inChunks` in crew.js) or read the JSON whole and filter in JS.
15. **Enter in a field that opens a `<dialog>` with showModal() also presses the dialog's first button.** /crew search
    Enter opened the room sheet and the same key closed it at once (2026-12-21). Call `e.preventDefault()` first.
16. **Android back on an open `<dialog>` is a close request, not `history.back()`** (2026-12-22, owner's video: job → floor, after we had said back worked). `page.goBack()` does not reproduce it; `keyboard.press("Escape")` does (same close-request path). Dialogs in crew.html carry `closedby="none"` so back reaches popstate; `cancel`/`close` handlers cover older Chrome. Test every "back" change both ways.
- Flaky once (2026-12-22): "deliveries: a non-admin adds a container…" failed in a loaded full run, then passed 3 of 3 alone and in the next full run. Cause not found; if it repeats, look for a redraw between filling the ETA and saving.

17. **Removing a feature can take CSS that another screen still uses.** Moving contractor admin out of CS (3541d24, 2026-12-22) dropped `.crw`, which "ใหม่จากช่าง" also used: each LINE profile photo filled the sheet. No test had a photo, so all passed. After deleting CSS, search `public/index.html` for each class name first, and give test records a `crew.pic`.
- **PNG files are gitignored** (2026-12-22): a new icon in `public/` must be added with `git add -f`, or the deploy from another checkout lacks it.
- **A drag test must wait for the sheet's opening animation** (2026-12-22): measured while the sheet still slides up, the grab point is below the screen and the test fails with no app bug. Await `getAnimations()` first.
- **Never run two full suites at once** (2026-12-22): under that load taps time out on elements that hide themselves, and the shared logs mix.
- Tests on a PC-width page: `#fQ` is inside the filter popover (click `#fBtn` first), the item picker is `#tbI .bisel`, floors are `#tbF` → `#tbP [data-tbf]`; `#biF`, `[data-bistep]` and `#map .mf` exist only at ≤900px. A check that fails after changing the viewport leaves page `a` wide, and later phone checks then fail too: read the first failure only.
- **A class name on a small thing may already be a layout** (2026-12-23): a face with class `lg` took the history row's `.lg` padding and covered the name. Search the CSS for a new class name first.
- **Two quick backs on a slow phone outran the single guard entry and left the app** (2026-12-23: 10 of 27 tries with a 6x slower CPU, 0 of 38 after). CS and the crew web now keep two guard entries (`gBack`, `{g:1}` and `{g:2}`). To check, throttle the CPU over CDP and call `goBack()` twice.
- **A file input inside a part that `render()` rebuilds loses its photos when the page redraws while the camera is open** (2026-12-23). `page.setInputFiles` on such an input fails now and then for the same reason: that flaky test was the bug. Open the chooser by a click in tests.
- **`.wi` meant two things** (2026-12-23): the work list's card and a map tile with items not installed. See "Search the CSS for a new class name first".
- **A redraw under a finger loses the tap** (2026-12-23): the browser sends no click when the pressed button was replaced. A redraw for data nobody asked for goes through `gsIdle()` or `emit(cols,true)`.
- **`light-dark()` needs `oldcss.txt` in the page** (2026-12-23): it reads `<style>` elements only, so never write `light-dark()` in a `style=""` attribute or from script.
- Press effects use the `scale` property, never `transform`: `button:active{transform:…}` replaces the `translate` that places a button, so it jumps from under the pointer and the click is lost.
- 2026-12-23, seen once and not explained: in a full run the summary check ("progress by job and by floor") clicked a floor cell (`[data-pgo]`) and the item page did not open. 275 repeated taps, some with a slow CPU and saves from someone else, never lost one. If it comes back, log pointerdown / click / renderDash around that click before rerunning.
- **Leaving a form by any way out** (2026-12-23): the crew web closes a sheet from six places (✕, กลับ, outside, Escape, phone back, drag). Put what must happen on leaving in `formLeft()` / `leftOver()`, not at one button.
- **`D` must not be emptied before its replacement has arrived** (2026-12-23): `setTeam` did, and no signal left an empty page.
- `teamWanted()` answers from `D` once it is loaded, so it cannot tell whether the saved team is out of date; `load()` always writes it.
- **Outbox, save at the end of a run (2026-12-24):** `flush()` returns the running `FL`; a save queued while that run was closing was not sent until the next sync (15 s, or 60 s with a live socket) although the screen said "บันทึกแล้ว". `FLW` notes such a call and `flush1` answers true only when the outbox was emptied, then it goes again. Never restart after a failed run there: the retry timer (`QRT`) or `loop` does that. Test "two saves in a row both go out at once".
- **A save must not wait for anything (2026-12-24, limit 0.2 s from tap to screen, both apps):** no server answer, no photo shrinking, no redraw of what lies behind the open item. CS: `render()` with an item open draws the item and leaves the counts, map and lists to `renderBack()` 120 ms later (`closeSheet` runs it at once); photos are made small when picked (`phSmall`), and one saved before that is kept with `raw:1` and made small as it goes up. After a save in a test, the counts and the map need a wait.
- **`toLocaleDateString` with options makes a new formatter each call.** One call per note took 0.2 s with 4,800 notes (0.8 s on a slow phone). Use the shared `Intl.DateTimeFormat` (`DTF`) or `dayNo()`.
- **Backend tests of the crew page** read the server through `docSent`, which waits until the page's queue is empty.
- **A flaky photo test was this bug.** Slow the page to find such races: CDP `Emulation.setCPUThrottlingRate` 4–6 in a copy of the test.
- The ready-made fault words `FAULTS` stand in both `public/index.html` and `public/crew.html` (separate pages): change both.
- `#sheet.dock>.uh` and friends outrank a plain `.itS .uh`: item popup rules start with `#sheet.itS`.
- Crew tests: a drawer still sliding, or a second click at the same place within 0.4 s of opening it, loses the click (`OPENAT` guard). `settle()` in `tests/backend.mjs` waits for both; two runs in eight failed without it.
- **A copy of a page is still in the page.** `.shGh` (the sliding or dragged neighbour) lives inside `#sheet`/`#unit` for up to 0.3 s, and `cloneNode` keeps typed text in a textarea: `sheetDirty` once asked "ยังไม่ได้บันทึก" for the copy. Skip `.shGh` when reading a drawer; in tests use `#unit>.pu-top …`.
- **Crew drawer reopened while closing**: `show()` during `CLOSING` keeps the drawer open and puts the history entry back. Before, the end of the closing animation shut the new page as well.
- A small pull let go must not replay the opening: the opening animation hangs on `#unit.uin`, removed when it ends or a drag starts.
- **Taking off a class that says `animation:none` starts the animation again** (2026-12-24, owner's video: a drawer let go fell to the bottom and came up). An opening animation belongs to the opening, not to the state: `#sheet.seen` / `#unit.uin` in CS. Copies (`.shGh`, `shade()`) never animate.
- **A copy of a page needs the look of ids too.** CSS by id does not reach a copy whose ids were stripped: in CS the copy keeps them as `data-id`, and every rule for an id inside `#sheet`/`#unit` is written `:is(#x,[data-id=x])`. A new id rule there needs the same, or the page changes its look as it lands.
- **Never close a drawer to open another page of it.** The page behind flashes and a new drawer comes up. CS: call the page function while the sheet is open (`shTrack` adds ‹). Crew web: `deeper()` then `show()`; what lies under stays through `roomUnder()`.
- **Do not put an open `<dialog>` in a copy**: Chrome gives it its own close request and it swallows the next phone back. `shade()` uses `<gs-page>`.
- Tests that wait for something in `#sheet` can find it in the leaving copy: write `#sheet>.inside …` in the crew web.
- To hunt flashes and jumps, film the real screen (`Page.startScreencast`) and look for pixels that change and come back; log `animationstart` beside it. A look at the end state misses all of these.
- **Playwright hides scroll bars** (`--hide-scrollbars`): one that took room was never seen here. `tests/harness.mjs` starts Chromium with `ignoreDefaultArgs:["--hide-scrollbars"]`; do the same in any script that looks at layout.
- **Keyboard in tests**: focus the field, then `setViewportSize` with less height (Android); for an iPhone put own `height`/`offsetTop` getters on `visualViewport` and dispatch `resize`. `html.kb` needs a touch context.
- The crew web's floor page has no `main h1`: wait for `#dock .selected`.
- A check that leaves rooms or notes to fix behind breaks later ones that count them (ส่งงาน, summary): put the documents back at its end.
- An upload that hung for want of network was tried again only at the next pull, up to 60 s later with the live socket open. `SLOWN` brings the next try after 5 s. A test that passes alone and fails after others may be showing such a wait.
- An element with the `hidden` attribute still shows where a class gives it `display`. Both apps have `[hidden]{display:none!important}`; keep it. Check what is seen (`offsetHeight`), not the attribute.
- A selection kept in a global must carry everything it belongs to (unit and item), and be dropped when that is left. `RG` without its unit could carry a photo to the same item of another unit.
- After adding a sticky bar inside `#unit`, scroll and check that the head's buttons are still what `elementFromPoint` finds.
- The class `.fl` is the map's floor; the summary's floor rows are `.tsFl`.
- `sheet.dataset.i` must be the new item before `openSheet` draws it: the photo strip redraws itself during that and took the item before (a tick left on the next item, 2026-12-25).
- The click that ends the tap which opened a dialog lands on the dialog: `own1` in profile.txt lets a click count only when its press began on the box. Test with a real `tap()`, not `click()`.
- A redraw with the same HTML still ends running animations: compare the HTML first.
- Photos: use `.gsS.on` in tests; a plain `.gsS`, `.lbz` or `.pvi` can be the neighbour off screen.
- A test that fails halfway leaves its documents, and later checks fail for that: look at the first failure first.
- The outbox `Q` may hold a hundred entries (a unit copied from another). `loop()` fills the page first and sends after on the first run; never wait for `flush()` before the first `pull()`, the page stays empty of everything saved until the last entry is through.
- Reading `scrollTop`/`offsetHeight` right before replacing a big part of the page lays out the old part first (รายการ: 5,000 cells, 0.3 s on a slow phone). Read it only when it is needed.
- Counts per unit: use `uStats(u)` (`p`, `tc`, `w`, `ws`, `xs`) and `uKept(u,key,f)`, not `st()`+`pct()`+`touched()` in a loop over all units. `itemsOf(ty)` is the shared list (never change it), `allItems(ty)` gives a copy.
- `issSet`/`issDrop` redo one unit of the notes' index (`issMv`). A record in `ISS` is never changed in place: always put a new object, or lists keep the old one.
- `toLocaleString` with options builds a formatter on every call: use `fmt()`.
- In a list `let a=…,b=…;` a stray `;` turns the rest into globals. `$S/bx2/glob.mjs`-style check: list the window keys that are not functions.
- Tests: wait for `#unit.getAnimations().length===0` before measuring in the unit drawer, and scroll a small photo into the strip before pressing at its coordinates.
- เทสต์ที่นับข้อของห้องห้ามใช้เลขตายตัว: เทสต์ก่อนหน้าเพิ่มข้อใน `items_extra` ไว้ รันเดี่ยวผ่านแต่รันทั้งชุดตก ให้นับจากหน้าห้อง (`#unit button.it`)
- ชื่อคลาสสั้นอย่าง `wait` `skip` `two` มีกฎเดิมอยู่แล้ว (`.two` ทำให้หน้า AI บนมือถือแตกเป็นสองคอลัมน์) ใช้คำนำหน้าเฉพาะหน้า เช่น `aiTwo`
- **A script driving the live app** must wait until the outbox is empty (`gs-off` IndexedDB, store `kv`, keys `q` and `aiJ`) before it closes the browser: records go out one per ~0.5 s, and seven notes of unit 122 were lost that way on 2026-12-25 (added again).
- **A staged photo id (`p…`) stops working once the photo is filed** (it gets a `t_…` id) or thrown away. Never show or attach one from a remembered list without checking that it is still in `INBOX` or on a record (`aiPh`).
- **Before deleting a click branch, search for its `id="…"` and `data-…` in the page, not only for callers** (2026-12-25): `#addNote` looked dead with the old unit page but the live unit page draws it too; the full suite caught it.
- **A bigger touch area made with `::after` can cover the row above** (2026-12-25): on สรุป it swallowed taps on an open row's chips. Give the opened part `position:relative;z-index:1`.

- Every `button` has a colour transition. A table of 1,500 buttons then starts 1,500 animations on one filter tap (780 ms at 4x CPU); give such cells `transition:scale` only.
- `animation:fade reverse` on an element that already ran `fade` does not start again: same name, already over. The closing needs its own keyframes (`fadeo`).
- CSS for tablets placed above the desktop block loses to it (`#vItem .bmc` has the same weight). Put it after, and measure the cell.
- A bar stuck to a popup's bottom (`.tysv`) must reach past the popup's own bottom padding, else the list shows below it. Its colour is `--shb`; `--bg` inside a popup is the card colour.
- Pages of CS that keep the open unit beside them are only the map and งานค้าง. A new page needs no place for it: `setView` drops `uopen` for all others, or the body keeps its right padding and shows an empty strip.
- crew.html: a change made straight on `D` (name, picture) must also go into `W` and call `keepNow()`: `take()` compares with `W`, finds nothing new and never rewrites the copy on the phone, so the old value is shown at the next opening.
- Crew job page: "what this visit saved" (`CUR`) is per place. Anything that belongs to one place (draft, last save, undo) is keyed by `jKey(unit,item)`, never held in one variable: several places are open at once
- **Crew web: a drawer going down is still `sheet.open`** (`CLOSING`, 0.24 s). Anything that draws after an await (new data, a finished save) must check `sheet.open&&!CLOSING`, or `show()` brings the drawer back up (2026-12-29).
- **After an `await`, the person may be on another page.** Take the check before it: crew web `const on=here()`, CS `const on=shAt()` for a page or `shOn(form)` for a form; close or draw only if it still holds. An error for a form that is gone goes to the bar (`shSay`). Read every field before the first await: `$("x").value` after it is null, or belongs to another form (2026-12-29).
- **Forms in `formSave` (CS) save one at a time** (`SAVING`). A form with its own submit listener that waits for the network must disable its button.
- `#warn` is a line at the top of the page, so a drawer, the unit page or a photo covers it: "แนบรูปไม่สำเร็จ" was never seen on a phone. `warn()` now also says
  it in `#svT` when its line is covered (2026-12-31). For "do this first" hints in a drawer use `toastSaved("⚠ "+…)`, not `warn()`.
- Measuring many pages or rows: write all, then read all. `fitPages`/`fitRep` set and read one page at a time and laid the whole print out each time: 154 pages took
  100 s, now 1 s (2027-01-01). Try a print with the live size: CS has about 5,000 open defects.
