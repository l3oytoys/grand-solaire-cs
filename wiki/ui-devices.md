# UI on phone, tablet, desktop

ต้นแบบผังชั้นช่างหน้าเดียวอยู่ใน [prototypes/atlas](../prototypes/atlas/README.md) เปิด gs-crew-simple.html เลือกชั้นและงาน กางแถวห้องเพื่อดูและแก้ทีละจุด เก็บสรุป ประวัติ และเลือกหลายห้องไว้ในเครื่องมือ ใช้ข้อมูลสำเนาของทีมและบันทึกผลในเครื่อง รอเจ้าของลองบนมือถือก่อนนำขึ้นเว็บจริง

[ต้นแบบ CS และ gs-crew รอบเลือกชั้นแล้วเห็นห้อง](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับการชี้ กด เลือก และใช้คีย์บอร์ดทั้งสองธีม ช่างกรองงานยังไม่เสร็จและย้อนผลรายจุดได้ ทดสอบ Chromium ด้วย check.cjs, panels.cjs และ hover.cjs ใน prototypes/atlas ใช้สำเนาเดิม 03:37 น. บันทึกในเครื่องเท่านั้น ยังไม่ deploy รอเจ้าของลองบนมือถือจริงก่อนนำไปใช้

[Light และ Dark แยกตามแอป](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 เปิดตามเครื่องครั้งแรก สลับจากหัวเว็บได้ทั้ง CS และ gs-crew จำค่าแยกในเครื่อง ปรับสีปุ่ม พื้นแผง ภาพ และตาราง ทดสอบ Chromium ผ่าน ยังไม่ deploy รอประเมินบนมือถือจริงและให้เจ้าของเลือกแบบ

[สีตามเว็บ Grand Solaire](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับต้นแบบ CS และ gs-crew ตาม CSS ของ www.grandsolaire.com ใช้ทอง #A8885B ชาร์โคล #222222 ขาว #FFFFFF แยกสีสถานะงาน ตรวจสีปุ่ม พื้นแผง และเมนูที่เรนเดอร์ใน Chromium แล้ว รอดูบนมือถือจริงและให้เจ้าของเลือกแบบ ยังไม่ deploy

[ปรับหน้าต่างและการเคลื่อนไหว](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 แก้พื้นดำในตัวอย่าง CS ห้อง 1002 เพิ่มไอคอนพื้นที่ ลากแผง ปัดภาพเปลี่ยนห้อง ปรับความชัดใน gs-crew ทั้งสองโหมด ทดสอบใน Chromium แล้ว รอเจ้าของดูแบบและลองบนมือถือจริง ยังไม่ deploy

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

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

## Modal sheet owns the touches (2026-12-15)
- While `#scrim` shows, CSS `html:has(#scrim:not([hidden]))` sets `overflow:hidden` and a document `touchmove`
  guard stops any move that nothing inside the sheet can scroll. Cause of the owner's report "the drawer lets me drag
  what is behind it": iOS passes a scroll the sheet cannot use (short sheet, or at its end) on to the page.
- The PC docked popup (`#sheet.dock`) has no scrim on purpose: the page behind stays usable.

## Category order is per unit type
- A unit with a type orders its category sections by `TYI.ord[type]` (`sections(ty)`), saved by both the
  hold-drag of a heading (`dragEnd`) and the menu's move up/down. `GSET.order` is only the default for untyped units.
- The category menu header says "ลำดับ N จาก M" and that the order applies to every unit of that type; move
  up/down name the neighbour ("ไปไว้ก่อน …").

## Owner's ask (2026-12-15): a real multi-device standard
Desktop still feels like a stretched phone. The owner wants each screen size designed properly (phone first, then
tablet, then desktop), clean, complete, not wordy, with motion where it helps. Not started; design first.
- Design reference for that pass: the open-source `ui-ux-pro-max` skill (MIT, github.com/nextlevelbuilder/ui-ux-pro-max-skill),
  checked 2026-12-15: its SKILL.md and a `--domain ux` search work offline (Python, CSV data). Not installed in this
  repo yet; ask the owner before adding it under `.claude/skills/`.
- Item popup swipe (phone admins, 2026-12-19) was removed on 2026-12-20 (owner "หน้า cs เอาปุ่ม ถัดไป ก่อนหน้า กลับมา swipe ไม่ถูกใจ"): phones use the ‹ › buttons (`#shPrev`/`#shNext`, `stepItem`) like desktop; the `.car`, `.shGh` and `SW` code is gone. **Reversed 2026-12-24** at the owner's word: the item popup swipes again, with the neighbour in view (see CS item popup below).

## Page frame of CS (owner's pick cs-layout-pc, 2026-12-22)
- Phone (≤900px): `#hd` is one line (page name `#vt`, account, photo inbox, search, filter); `#nav` is the bottom menu (สรุป, ผังห้อง, รายการ, งานค้าง, เมนู). It hides while a unit is open. The number box and filters show only after the filter button, or while the number box has text.
- PC (≥901px): layout B, see below. The map has the full width; an open unit is a panel on the right. Closing it brings the unit's card back into view.
- One set of buttons: `placeNav()` moves `#vt`, `#who`, `#inboxBtn`, `#srch` and `#fBtn` between the two places at 900px. The totals strip (`#tot`) is gone; the numbers are on the tabs and in สรุป.
- Unit page on a phone (option 1): counts in one row, items in rows that fill the width, "เสร็จ n/m" per area.
- CS installs as an app: `/cs.webmanifest` (src/index.js `csManifest`), icons `cs-192.png` and `cs-512.png`, and เมนู → ติดตั้งแอปลงเครื่อง when the browser offers it. Without a manifest, a home-screen icon opens with Chrome's title and address bar on top. An icon made before this must be removed and installed again.

## Back and drawers (owner 2026-12-22 "กด back … ดัน back slide ออก")
- Back through history lets Chrome on Android slide the whole page sideways. While a drawer, long-press menu or photo is open on a touch screen, a `CloseWatcher` takes the back gesture instead (`bwSync`/`bwBack` in both apps), so history does not move and the drawer goes down. The crew web has one watcher per step (job → room → floor). iPhone has no CloseWatcher and keeps the history path.
- CS: `closeSheet()` hides `#sheet` at once for the code; the class `bye` keeps it on screen for 220 ms while it slides down. `openSheet()` ends that early (`byeEnd`).
- An open unit is a drawer too (2026-12-24): one watcher of its own under the item popup's. iPhone and history `back` close it the same way.
- Not checked on a real phone yet: headless Chromium cannot show the Android gesture. Tests call `requestClose()`.

## CS on a PC: layout B (owner 2026-12-22 "เอาแบบ B")
Only `@media(min-width:901px)`; phones keep their own layout. `placeNav()` moves the same elements between the two, so ids and handlers are single.
- `#nav`: 236px with names, 68px icons when folded (`body.mini`, `#navMin`). At ≥1200px the choice is kept in `gsNav`; from 901 to 1199px it starts folded every time. ตั้งค่า (`#menu`) and the account (`#who`) sit at the bottom.
- `#dtop` (60px, sticky): page name, search (`#srch`, key `/`, opens `searchSheet` as `.sheet.srT`), ใหม่จากช่าง (map only), ตัวกรอง (map and งานค้าง), ส่งออก (`#xpP`: สรุปข้อความ, Excel, พิมพ์).
- `#dtb` (sticky under it, map and รายการ only): floor stepper `[data-tbs]` + `#tbF`, then map: chips and mode; รายการ: item picker (`#tbI`), legend and Copy text (`#tbX`). `--tp` is the height of both rows; sticky things below use it.
- Floor panel `#tbP`: every floor, tinted by % passed, with %, or units found when filtering, or ✗ units to fix on รายการ; crew problems count and N. `tbFloor(fs,cur,info)` is called by `renderMap` and `biView`. Both pages share the floor (`MF`). The old floor column `.mfs` is phone only.
- `DP`/`dpSet`: one popover at a time; a press outside or Esc closes it. `#fQ` lives in the filter popover; a full number still opens the unit at once.
- รายการ: `.bimx` scrolls in its own box, with unit numbers, item names, category and "ชั้น N · n ห้อง" always in view. The scroll place is kept in `BI.y`/`BI.x` because every sync draws the table again.

Parity with the old PC screen: five pages and badges ✓, search all ✓ (one box), unit filter ✓ (in ตัวกรอง), filters, count and clear ✓, text/Excel/print ✓ (ส่งออก), menu and account ✓, floors with % / found / crew problems / new ✓ (panel; the small bar per floor became the tint and the tooltip), floor plan ✓, team/stage legend ✓, recent updates and add rooms ✓, item picker ✓, floor counts ✗ and ยังไม่ติดตั้ง ✓ (✗ on the tile, both in the tooltip), status filter ✓, copy text ✓.

## Question boxes (owner 2026-12-23 "ไม่สวย เห็น url")

- `gsAsk(title,{m,yes,no,red,val,ph,max})` in `public/profile.txt` (put into the CS, crew and LIFF pages by `src/index.js`) replaces `confirm`, `alert` and `prompt`. It returns a promise: true/false, or the text/null when `val` is given; `no:""` only tells. The lint fails on a browser box in `public/`.
- Back, Escape and a tap outside answer no. On iPhone, back comes through history: the box swallows it and goes forward again. `gsAsking()` tells `bwBack` that the back was for the box.
- `mayClose(go)` in CS and `mayChangeItem(go)` in LIFF run `go` at once when nothing is unsaved, else after a yes. Tests answer with `answer(page, act, reply)` from tests/harness.mjs.
- Left as the browser's own: leaving the page while a photo batch is still going up (`beforeunload`; browsers do not allow another box there).

## Top row of an open unit in CS (owner 2026-12-23 "ชั้นไม่ต้องมี, ประวัติอยู่ด้านล่างแล้ว")

- The floor chip and the clock are gone from `.umeta`; the row fits one line on a phone. The full change log (`#unitLog`) is now the button "ดูว่าใครแก้อะไรบ้าง" at the foot of the unit, under ประวัติ (which holds notes and photos only).
- Room photos use the line icon `image`, not an emoji; its count is neutral. Yellow means photos waiting.
- Owner picked B: a word under every icon (แปลน, รูปห้อง, รอคัด, จดโน้ต, แก้ไข) in one even row, and the type under MOTI/POY. Same day: the type moved into the plan button in place of the word แปลน (owner "เราเอาไปวางแทนคำว่าแปลนได้เลยนะ"); a type without a plan keeps its pill under MOTI/POY. Mirror shows only on the plan (owner "mirror ไม่ต้องแสดงข้างหน้าก็ได้"). Admins reach the type's items from the plan sheet ("แก้รายการของแบบ …").
- Room details (`infoLine`: Priority, house number, size, view, furniture, then the sale) stand right under the number on phone and PC. On a phone they used to sit at the very bottom unless the room was Priority (owner "ห้องที่มีรายละเอียดหละ ไม่เห็นจะไปเอามาดู").
- Item boxes are one width on every screen (owner "การแบ่ง box ไม่เท่ากันเหมือน desktop"): 3 columns on a phone, 2 at 320 px, 6 on a tablet. The four counts share the row equally, with the word under the number.
- A long step name (ลูกค้าเข้าตรวจห้อง) is cut with "…" on a narrow phone instead of running under the type pill.

## Arrows (`NAVB`, 2026-12-23 "ต้องกดซ้ำๆ")
Photo arrows, full-screen arrows and the item arrows move on `pointerup`, not on `click`: a finger that drifts more than about 15 px gets no click from
the browser and a swipe needs 50 px, so such presses did nothing. Lifting within 60 px of the press moves once, the click that may follow is dropped,
and a key press still works. A new arrow of this kind goes in the `NAVB` list.

## Floor map marks (2026-12-23)
- The orange frame on rooms with a crew problem is gone (owner "กรอบส้มคืออะไร ต้องมีหรือไม่", "จะดูตัวที่เพิ่งเข้า ยาก"): "! ปัญหา N" in the tile says it, and the filter stays.
- One frame only: the open room (`.sel`), else the room opened last on this device (`.last`, `LASTU`, localStorage `gsLastU`). It stays after leaving the room and after
  the app is closed; the floor is kept the same way (`gsMapFl`). The app opens on the map, not in the room.
- FLOOR (owner "หาจุดวางคำว่า FLOOR เล็กๆ ตรงกลาง", picked A "จัดช่องไฟหน่อย ไม่ balance"): `.flW` over the phone's floor strip, 8px above and below; on a PC it stands over the number in the floor button.
- People of the last 15 minutes are a badge over the tile's lower right corner (owner "ทำเป็น badge ติดอยู่นอกกรอบ ถ้ามีหลายคนก็ซ้อนกันไป"): up to three faces overlap, more show two and "+n". The red N keeps the upper right corner.
- `.c.wi` tiles once took the work list's `.wi` frame: 8px shorter than their neighbours and clipped. That rule is now `.wi:not(.c)`.

## The person's own menu (owner 2026-12-23 "avatar … จะต้องมีเมนูของตัวเอง ทำ popup ออกมาก็ได้ มีเปลี่ยนชื่อ เปลี่ยน pw", picture A)
- `#who` opens `#meP` (`mePop`), one of the popovers in `DP`: change name, change or remove photo, change password, sign out. These left the main menu; Users moved to the admin group there. Back, Escape and a tap outside only close it.
- `POST /api/name` changes one's own display name (read-only accounts too), with the same audit row as an admin's rename. Saved work keeps the name it was signed with; `faceBook` finds the picture under current and earlier names.
- Face sizes: 32px in the header, search, people lists and new-from-crew; 24px beside a name; 22px on a tile; 44px in the own menu.

## CS item popup like the crew web (owner 2026-12-24 "เอา cs ปรับให้เหมือนของช่างเลย", "ตามภาพ ใส่ปัดด้วย และ ข้อต่อไปไม่ต้อง ปรับเรื่องช่องว่าง")
`itemHTML(i)` draws it, `itemSheet(i)` opens it (class `itS`). Everything the old popup did is still there except the next-unchecked button, which the owner dropped.
- **Head** ("ขาดหัวแบบ drawer ด้วย"): on a phone a low drawer with a handle; the head stays while the page scrolls. Pull the head up for more room, down to go back low, down again to close. Typing opens it taller.
- **Swipe** ("เวลาปัดซ้ายปัดขวาจะเห็นอันก่อนและ…อันถัดไปด้วย"): a sideways drag shows the neighbour beside it (`ghMake`/`ghMove`/`ghEnd`, `.shGh`, a copy without ids). A short drag springs back; unsaved words ask first.
  Drags that start on text boxes, suggestions, the photo strip, the viewer or the left 20 px are left alone. ‹ › and the arrow keys slide both pages (`slideGo`, below).
- **Status** saves on a tap; "✓ บันทึกแล้ว … เลิกทำ" (`lsMark`, `lsUndo`) puts back the statuses, linked items, reopened fixes and photos of that tap. Offered only while the item still reads as the tap left it.
- **Note box** always open. Save is off until there are words or photos. No keyboard by itself on a phone. Camera and gallery are separate inputs; the camera one is hidden on a computer.
- **Suggestions** (`tipRow`, `tipSort`, `tipTap`): the team's own words, then `FAULTS`/`WAITS` for that item and status; typing brings the near ones first, a tap finishes the word, a second tap takes it out. Hold still edits. Other forms keep `qtChips` (top 5 and ดูเพิ่ม).
- **Words** (owner 2026-12-24): "ผู้รับเหมา" became "ช่าง" on every CS screen, print and Excel file; English stays "Contractor" ("trade" is not used by the team; Technician and งาน / Jobs were considered and dropped).

## CS drawers and the two-page slide (owner 2026-12-24 "drawer ยังไม่ครบนะของ cs", "ยังไม่เห็นหน้าถัดไป หน้าก่อน", "ปรับสีให้เห็นเป็นหัวด้วย")
- **Head of every drawer**: class `hdS` on `#sheet` (handle, title, ✕). The head is `--card`, the page `--bg`; children get `--bg:var(--card)` so boxes stay visible.
- **Room** (`#unit`): phone = drawer from 8 px under the top to the bottom, over the map, with scrim `#uscr`; 901 px and up = full height at the right, 360-440 px, the map beside stays in use. Closes by pull down, ✕, scrim, Escape, back. `uopen` open, `ubye` going down, `#unit.uin` opening. Head: number and step, team, ring, ‹ › (`.unNv`), ✕. No next button at the bottom.
- **‹ ›** (`slideGo` in CS, `pageCopy`/`glide` in the crew web): a copy of the old page (`.shGh`, no ids, inert) leaves while the new one comes in, 260 ms. The box keeps its height, so the item popup beside the room is always 76 px to the bottom. Reduced motion changes at once. A second press finishes the first.
- **Photos of the room** is an icon with a count in the note box's button row, not a box between the statuses and the note.
- **Photo viewers** (both apps): the photo beside follows the finger (`.lbx`, `.pvx`).
- Computer: the page's own scrollbar (10 px) stays at the right of the room drawer.

## Drawer motion, both apps (2026-12-24)
Owner's two videos ("จุดที่ต้องแก้เรื่องสี กระพริบ การเด้ง", "เวลาเปิดแล้วหน้า checklist มันหาย … เหมือนแก้ไม่ใช่จาก root cause") and "ไปย้อนดู ทุกๆการให้แก้ จะต้องแก้จาก root cause แล้วไล่แก้ด้วย".
- One rule: what lies under a page stays in sight, and nothing is closed only to be opened again.
- Crew web, phone: whatever opens from a room (job, print, search) comes up over it and goes down again. `roomUnder()` draws the room in a closed shadow root under the one `#sheet`; `goDown()` lets a copy of the page leave. Edit note and search results move sideways (`glide`), and the drawer's top edge moves to a new height.
- Crew web, computer: the panel at the right stays under a print, search or menu, so the map keeps its width.
- CS: a page opened from the menu replaces it in the same drawer, same height, with ‹. The phone's back goes one page up where ‹ shows, then closes. ✕, a pull down and a press outside still close all.

### Keyboard, scroll bars, corners (2026-12-24, second round)
- **Keyboard** (owner: "keyboard ฝั่ง cs เปิดไม่สุดแบบช่าง แก้ from root cause", "ไล่ดูจุดอื่นด้วย"). No page knew the keyboard was up. Android: `interactive-widget=resizes-content` in the viewport makes the page shorter. iPhone: the same small script in `index.html`, `crew.html` and `liff.html` reads `visualViewport` and sets `html.kb`, `--kb` (covered), `--vv` (left to see), `--vt` (how far the view moved). While `html.kb` holds, a drawer uses all that is left, the bottom bar is away, and `show()` keeps the whole note box with its save button under the head. A new drawer or fixed box with a text field needs nothing unless it has its own place on the screen: then give it an `html.kb` rule.
- **Scroll bars** (owner: "เจอละมันกระตุกตรง scrolling bar"). The styled `::-webkit-scrollbar` took 10 px from long pages only, so a swipe from ต้องแก้ไข to เสร็จ moved everything. Styled bars are now for a mouse only; on a computer the item drawer (CS) and room/job panel (crew) keep the bar's place (`scrollbar-gutter:stable`).
- **Drawer corners**: `#sheet` and `#unit` on phones are 99.5% solid on purpose. Solid, Chrome drops what lies under their round corners after a swipe.
- The unit that slides in beside another wears its NEW frames already (`crewItems(root,k)`).
- What lies behind a crew drawer is blurred as in CS; the job opened last has a blue frame in its room (`.it2.last`).
- A swipe in CS: the map, counts and lists behind are redrawn after the slide (`renderBack`), and the landing page takes over the loaded photos of its copy (`stripKeep`; crew web `hold`/`lazy`).

### Search in long lists, and a third sweep (2026-12-25)
- Owner: "เพิ่ม search" on the crew web's "เลือกงาน", and "ไล่ดูจุดอื่นต่อด้วย ทั้ง cs และช่าง".
- **Search**: crew "เลือกงาน" and a team's jobs (`pkBox`, `pkN`, `pkFind`; rows carry `data-n`), CS item picker (`#biQ`, `.bsi[data-n]`). Thai, English and the area match, every word must be there. Enter picks when one row is left. The drawer keeps its height while the list shrinks. On a phone the keyboard does not open by itself. While searching, "all jobs", "select all" and the area boxes are hidden, because they act on rows that are not seen.
- **`hidden` did not hide in the crew web**: `.mgp{display:flex}` and the button style beat the browser's own rule, so "ค้นหาชื่อช่าง" never hid anyone. crew.html now has the global `[hidden]{display:none!important}`, as CS has.
- CS computer: the search box in the top bar starts at the same place on every page (it was centred between the title and the page's own buttons, so it moved up to 128 px between pages). Crew web computer: every page but the floor has the same width.
- The photo inbox keeps the room of the AI quota box while it loads (`.qWait`), so the drawer does not grow.
- A drawer that keeps the height of the page before it (`min-height`) gives it up while the keyboard is up.
- Small buttons on phones (team and sort switches, whole floor / clear, combined units) are 44 px high. The ✕ of a search box takes the text colour.

## Cost of a swipe (2026-12-25, owner "มันกระตุกไม่ลื่นๆ")
- Cause: `backdrop-filter` is worked out again on every frame in which anything over it moves, so the blur behind a popup was the dearest part of a swipe (CS 1.7 s of GPU time per 4 swipes in the test browser, 0.6 s without).
- Rule: while a page slides, the blurred layer ends at the popup's top edge (`veil()` in both apps, class `cut`), and the popup's own shadow is the dark of the rest. The blurred box must not carry a shadow itself (the filter covers it) and must end by `Math.ceil` of the top, not one pixel lower: 2 px of overlap costs the whole saving.
- Moving parts have `will-change:translate` only while they move. The document's `touchmove` guard leaves early when a drag already took the touch.

## Summary page (2026-12-25, owner "เอาหน้าสรุปใหม่")
- `renderDash()`: one number, team switch with each team's %, four counts (`data-dkpi`), a chart with a bar per floor (`dsSky`), one table on the same floor axis (`dsRow`/`dsBody`). `DBY` = by contractor/job/floor, `DSO` = order (slow, fix, wait, ord), `DGT`/`DOP` = what is open. Strips are one SVG with a path per status.
- Every number is counted in units per job: a contractor's row is the sum of its jobs (`progOf().tr`), and the contractors add up to the building. Before this a contractor was counted in points.
- A row opens in place (`dsToggle`), without redrawing the page; a redraw writes nothing when the HTML is the same.
- Phone rows only open; their numbers become buttons inside. On a computer the numbers are links and a floor of a strip opens its units. Tooltip and floor line: `dsAt`/`dsLine`.
- "Compare teams" and "Sales and handover" are folded at the bottom.
- Containers on the summary (`shipDash`, owner 2026-12-25 "คอนเทนเนอร์ ใส่ข้อมูลด้วยไม่ใช่หายเลย"): counts by state, the six that come first as `shCard`, then how many arrive in each later month. Before, only the next 7 days showed, so the card was empty.
- Suggestions under the note box: a tap never reorders or hides them (`TIPT` in `tipSort`), only typing does; status names are not offered (`TIPN`).
## Shared pieces in `public/profile.txt` (2026-12-25; injected into every page's head)
- **Dropdown** (owner "แก้ไขพวก drop down ไม่เข้ากับเวป"): every `<select>` opens the site's own list, `dialog.gsP`: a drawer on a phone (`.dr`), a list under the field on a computer (`.an`). The `<select>` stays and gets `input` and `change`, so code that reads it needs nothing. Search box from 13 options. Arrow colour is `--chev`. Date fields are still the browser's own.
- **Photo row** (owner "เอาแบบ google photo"): `gsGal(box,{make,leave,key})`, used by the walk photos (`ibvGal`), the CS full-screen viewer (`LB.tr`) and the crew viewer (`PV.g`). Only the photo on screen and its two neighbours exist (`.gsS`, the current one `.on`). It follows the finger, a flick or a quarter of the width changes the photo, the first and the last are ends (no wrap-around), a press that does not move never changes it.
- **Suggestions** (owner "มันต้องทับไป แต่ถ้าเป็นคำใหม่ ก็เพิ่มไป"): `gsTip.put` is the one rule for both apps and the CS edit forms. A tap writes over the words being typed when they begin the suggestion, are part of it or are one slip away; other words stay and it is added after a comma. Different numbers are never written over. `gsTip.book` counts spellings that differ by a tone mark or space as one, under the usual word.
- **A press keeps the place** (owner "กดอะไรก็แล้วแต่มันรีเซ็ตตำแหน่ง"): `openSheet` keeps the scroll of the same page, `itemSheet` keeps it for the same item; the next item starts at its head. `unitHold(fn)` keeps the item in view where it is while things above it come or go. In the crew web `show()` does this for the same kind and title.

## Outstanding page งานค้าง (2026-12-25, owner ticked the mockup)
- `renderFix`: three counts as tabs (ต้องแก้, ยังไม่ติดตั้ง, เสร็จแล้ว), contractor chips with counts (`fxChips`, over the hidden `#fTr`), then lines floor by floor in map order, past-due first. Pass is on the line. On a computer the item opens in the right column.
- The same HTML is not written again: a save draws the list twice, and the second time used to cut the slide of the rows short.
- **Status already on** (owner 2026-12-25 "if we used copy from otther room its cant add photo and comment on the same status"): in both apps a tap on the status that is already on saves the words and photos waiting under it, the same as บันทึก. With nothing waiting it still does nothing. The second half of a double tap (0.7 s) does not save.
- **Sorting photos** (owner 2026-12-25): the big photo fills its place on every screen, no bars (`object-fit:cover`, `.ibvSh` and `#ibv`); a tap shows the whole photo. Up to 900 px the item drawer takes the whole screen while sorting, with a handle that closes it; lying down (height up to 560 px) the photo takes the left 46% and stays. A pick moves nothing in the strip, and used photos keep their old place with a green mark on the next visit (`WALK`, `GET /api/walk?k=`, read from the audit rows of the inbox). Escape or Back with the photo menu open closes the menu only.
- **Dropdowns**: every own list (`gsP`) shows an icon per choice, given by `window.gsOpIc` of each app. No emoji in option texts.
- **Sideways rows** (floors, suggestions, chips, small photos) slide with the mouse wheel and by pulling, both apps (`profile.txt`).
- **Note forms**: the item popup, the edit form of a note, the whole-unit note and the CS step form are the same card (`.jc`, `tipRow`, `.jf`). A suggestion already in the text is marked and a tap takes it out.

## Look A, both apps (owner 2026-12-31 "เอาแบบ A"; ideas of react-bits, magicui and motion, own code, no library)
- Shared part in `public/profile.txt`: shadows (`--sh1` card, `--sh2` raised, `--groove` track, `--ink2` + `--inkhi` dark mark) for light and
  dark, and `gsFx`. Each page's own part is the block `/* Look A` at the end of its `<style>`: soft shadow in place of an outline.
- A chosen button draws its mark in `::before`; `gsFx.rows([[row selector],[row, "fill"]])` moves it from the old button (or fills a status
  from the finger). A save redraws the row while the mark moves, so the move is carried on in the new row. A new row of choices: add it to
  the `:where(...)::before` list, the chosen list and `gsFx.rows`.
- `gsFx.nums` rolls a changed count in an overlay; the real text is right from the first frame. `gsFx.shine` runs one light round a unit that
  became complete; in the crew web it waits until the drawer is closed.
- The bottom bar floats 8 px above the edge; toasts on a phone sit at 86 px. The "saved" word takes no taps and moves down in the photo viewer
  (it had covered the pick button).
- Look A's block comes last, so a shadow in it wins over an older state rule of the same weight. It hid the ring of a picked ยังไม่ตรวจ unit
  (`.mark.s0` over `.mark.sel`) and the focus edge of the note box. Give a new line there `:not(.state)`, and leave flat list rows (`.fxW .wu`) out.
- All two or three-way choices use one track: `.tseg`/`.seg3` in CS, `.seg2`/`.mgsg` in the crew web. The old outlined `.sg` is gone.
- Crew, several units at once: `.msbar` is a card of its own at 86 px over the floating bar; `#notice` goes above it.
- Cost, CPU slowed 4x: shine and inner shadow on the small bars of 50 cards cost a frame per floor change, so only the floor's big bar has
  them. No live backgrounds, no blur, only transform, opacity and one clip-path.
