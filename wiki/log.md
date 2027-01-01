# Log

Append one line per change, decision or lesson: `YYYY-MM-DD · what · where`. Newest at the bottom.

- 2026-12-09 … 12-13 · see [features](features.md) for everything built before the wiki existed
- 2026-12-15 · category hold-drag now saves the per-type order; menu shows position and neighbour · [ui-devices](ui-devices.md)
- 2026-12-15 · inbox triage taps keep the sheet's scroll position · [photo-inbox](photo-inbox.md)
- 2026-12-15 · inbox photos staged in R2, sent to Telegram once on use; upload retry key stops duplicate posts · [photo-inbox](photo-inbox.md)
- 2026-12-15 · AI reads the unit number only, at pauses between rooms · [photo-inbox](photo-inbox.md)
- 2026-12-15 · modal sheet blocks scrolling/dragging the page behind · [ui-devices](ui-devices.md)
- 2026-12-15 · wiki replaces HANDOVER.md (deleted); `wiki-keeper` agent added · [index](index.md)
- 2026-12-15 · AI reads every photo again (owner: counting seconds is not reliable); 384 px images keep it cheap · [photo-inbox](photo-inbox.md)
- 2026-12-15 · triage redesign v2 mockups (checklist-first, "ที่เหลือผ่านหมด") shown; waiting for the owner · [photo-inbox](photo-inbox.md)
- 2026-12-15 · triage v2 rejected ("ต้อง simple กว่านี้"); v3 defects-only clickable prototype published (private artifact) · [photo-inbox](photo-inbox.md)
- 2026-12-15 · triage v3 rejected (keep our UI; "simple" = simple steps); v4 = check photos inside the existing unit page, mockups shown · [photo-inbox](photo-inbox.md)
- 2026-12-15 · shipped walk-photo checking inside the unit page (owner picked v4), version 2e4846b6 · [photo-inbox](photo-inbox.md)
- 2026-12-15 · all entry points (hub room list, 📥 icon, one-room sort) open the walk-photo viewer; old sheet under "จัดการรูป" · [photo-inbox](photo-inbox.md)
- 2026-12-15 · several walk photos per job (pick thumbnails in the item popup); a tap beside a photo in the lightbox closes it; version 0334fb8b · [photo-inbox](photo-inbox.md)
- 2026-12-15 · old room-photo sheet merged into the viewer (camera/add/whole-unit/delete there, opens with no photos); new version = tap bar, no auto reload (owner); version dcb91e5a · [photo-inbox](photo-inbox.md), [owner](owner.md)
- 2026-12-15 · owner: room checking is hard to use. Their real flow: walk the floor, door-number photo splits rooms → upload → sort → check each room item by item against its photos, attach a photo only where wanted; fewest taps, zoomable photos. v5 mockups (photo stays visible, 📎 ใช้รูปนี้ on the photo, status = save + next item) shown; waiting for the owner · [photo-inbox](photo-inbox.md)
- 2026-12-15 · v5 room check shipped to admins only (📎 on the photo, popup below the photo, status = save + next item); non-admins keep v4; menu switch "ดูแบบผู้ใช้ทั่วไป" for admins · [photo-inbox](photo-inbox.md), [owner](owner.md)
- 2026-12-15 · flaky once: "a read-only user sees the read-only badge…" timed out on the #warn text; passed on rerun · [traps](traps.md)
- 2026-12-16 · photo flicker on › fixed: re-renders keep the viewer's <img> (`ibvKeep`), a new photo swaps in once decoded; owner then asked for "หน้าเลือก status แบบเดิม" (asking which part) · [photo-inbox](photo-inbox.md)
- 2026-12-16 · owner picked "หน้าตา popup แบบเดิม": v5 popup back to its usual look (no fixed half viewer), keeps 📎 + auto-next, adds a row of all room photos + 🔍 ดูรูปใหญ่ (lightbox with 📎); flaky once: non-admin walk test timed out on "2/3" after ›, passed on rerun · [photo-inbox](photo-inbox.md)
- 2026-12-16 · v5 popup revert deployed (aa730486, live-checked); LIFF contractor app mockup (#ติดตั้ง command → floors/rooms/types → fill + photos) sent, waiting for answers · [open-items](open-items.md)
- 2026-12-16 · owner: contractor entries flow into CS with contractor info; contractors see type/floor plans; mockup ⑥–⑧ sent · [open-items](open-items.md)
- 2026-12-16 · owner answered the contractor-app questions (team goi, ตู้อ่าง first, CS re-check, history); explored office-v2 bot; mockup ⑨–⑬ sent · [open-items](open-items.md)
- 2026-12-16 · owner: no CS approval step; contractor install = done + NEW badge for CS; responsible = team goi; other teams later; mockup Ⓐ–Ⓓ sent · [open-items](open-items.md)
- 2026-12-16 · contractor LINE app built: /liff + /api/crew (LINE token auth, team goi), CS NEW badge + ทีมช่าง LINE admin sheet (admins only); no LINE pushes (owner: they cost money, CS uses only the web) · [crew-app](crew-app.md)
- 2026-12-16 · LIFF 2003699901-bsMFjuhv set (LIFF_ID); office-v2 flex template fx_crew (#ติดตั้ง, #install, #ช่าง) added · [crew-app](crew-app.md)
- 2026-12-16 · owner: contractor app works in LINE; NEW badge released to all CS users (team settings stay admin) · [crew-app](crew-app.md)
- 2026-12-16 · owner: contractor app slow → /api/crew/data reads only the team's notes + r2 b/e (1.84 MB → ~0.32 MB from D1), unit list cached 60 s, LINE token check cached 10 min (caches.default), app loads data in one call, uploads photos on pick, updates itself after a save · [crew-app](crew-app.md)
- 2026-12-16: crew data r2 narrowed to the team's items (~13 KB, total ~40 KB).
- 2026-12-16: contractor app: note count badge (💬) on rooms and item card, tap-to-add quick texts from earlier notes (owner picked mockup A).
- 2026-12-16: contractor app: LINE back swipe steps back room → floor → floors (history entries) instead of closing LIFF.
- 2026-12-16: CS walk-photo check (frontend.mjs ~1057, '2/3') failed 3 full runs in a row, passed alone and on the 4th full run: load-timing flake, not yet fixed.
- 2026-12-16: CS admin sheet: move a contractor to another team (dropdown), list members of deleted teams.
- 2026-12-16: contractor app speed part 3: opens instantly from last data (localStorage), parallel LINE/D1 reads, member cache 30 s.
- 2026-12-16: walk-photo check now waits for the 'added 3 photos' toast before stepping (fixes the load flake at ~1057).
- 2026-12-16: contractor app: floor progress (x/y + bar), floor summary bar, grey rooms not yet entered (owner picked A).
- 2026-12-16: contractor app: press-and-hold own entry to edit or delete (delete undoes installed), touch feedback.
- 2026-12-16: contractor app: CS categories and repeats (bathroom 1/2) per unit type; join without team, approve by Telegram buttons (photo group) or CS.
- 2026-12-16: contractor app: long-press works on real phones, live updates (WebSocket), everyone's history with filters, light/dark menu at the avatar.
- 2026-12-16: contractor app: history search (room/person/item/text + date), full-screen photo viewer with swipe/save/delete, button renamed ลงบันทึก/แจ้งปัญหา.
- 2026-12-16: contractor in several teams: CS adds/removes per team card, the app switches team from the avatar menu.
- 2026-12-16: contractor app: app admins (edit anyone's entries, all teams), status switch back without delete, 💬 counts contractors only, distinct room states (done/partial/not installed/not entered).
- 2026-12-16: contractor app: an item with a contractor entry shows 'ยังไม่ติดตั้ง' instead of 'ยังไม่ลงงาน' (display only).
- 2026-12-16: contractor app: history tab shows contractors only; ✓ ติดตั้งแล้ว moved right, both status buttons coloured.
- 2026-12-16: contractor app: edit an entry's photos (remove/add/view), category chip on item cards and in the header.
- 2026-12-16: contractor app: per-person summary, several rooms at once, offline queue, my open problems in the fix tab; Telegram captions plain text without emoji.
- 2026-12-16: Telegram join-approval message and buttons without emoji.
- 2026-12-16: contractor app: hold a room number to pick several rooms (no separate button); walk-photo test taps 'next' again under load.
- 2026-12-16: CS map: NEW from contractors shows as a small 'N' dot.
- 2026-12-16: contractor app fix tab shows CS details: inspector name, date, text and photos.
- 2026-12-16: contractor app: first tab renamed 'งานติดตั้ง'.
- 2026-12-16: contractor app: job filter chips (ทุกงาน / each item) on home and floor maps.
- 2026-12-16: contractor app: progress in the header (top right); job chips show the category; editor keeps the status unless changed.
- 2026-12-16: contractor app: header shows the team only; CS notes in the room show 'ผู้ตรวจ <name>'.
- 2026-12-16: owner decision: the 10 entries flipped to problem by the old editor label are fixed by hand in the app, not by a data repair.
- 2026-12-16: CS photo check (desktop): 'ใช้รูปนี้' moved to the photo's bottom-left; the item popup covered it.
- 2026-12-16: room check redesign: mockups A/B/C, owner liked C but needs continuous photo browsing plus the rest of the checklist; agent brainstorm → mockups D and E sent, waiting for the pick.
- 2026-12-16: crew join requests go to admins' own Telegram chats (linked from CS > ทีมช่าง LINE); Telegram buttons also add, move and take contractors out of teams; "ทีม" lists contractors. Owner: "ให้มันส่งอนุมัติในส่วนตัวได้ไหม ไม่ใช่ส่งในกลุ่มรูป", "ให้เลือกได้ด้วย ปรับ ย้าย เพิ่ม ทีมได้".
- 2026-12-16: owner replied "d" to "D or E?" for the room check redesign (read as: build D, admins first; confirmed before building).
- 2026-12-16: room check D shipped for admins (zone checklist with 4 inline statuses beside/under the photo, ✗ details inline); v5 auto-next removed. Telegram admin chats get a bot menu (/pending, /team, /help).
- 2026-12-16: owner on the photo tool row (hint + จบ + ถ่ายรูป/เพิ่มรูป/รูปทั้งห้อง/ลบ): "ยังไม่เข้าใจการใช้งาน ดูแล้วมัน งง". Mockups sent: ก (＋เพิ่มรูป tile first in the strip, "รูปนี้: เก็บเป็นรูปทั้งห้อง / ลบรูปนี้" row under the strip, "✕ ปิดรูป" on the photo instead of จบ) and ข (one "⋯ จัดการรูป" button on the photo opening a labelled menu). Waiting for the pick.
- 2026-12-16: owner picked ข for the photo tools: one "⋯ จัดการรูป" menu on the photo (admins, room check D); the tool row and hint text are gone there.
- 2026-12-16: desktop photo menu sits inside the tall photo under its button (it covered the button at first, seen on live); test checks it opens below.
- 2026-12-17: data fix at the owner's ask ("เมื่อวานเย็นๆเราลง ยาแนวระเบียง ย้ายไปเป็นยาแนวห้องน้ำให้ที กดผิดเพราะมองไม่เห็นหัวข้อ ว่าห้องไหน"). Team แม่บ้าน had saved ยาแนวระเบียง (`cmxjtiixwjgha`, category gbalcony via groups.move) as done in 8 units (301-304, 343-346) at 19:40 on 12-16. Balcony grout set back to its earlier `w`, bathroom grout (`cmxflt51s066`, category 0) set to `1`, the 8 notes repointed to the bathroom item; each write has an audit row "ae (Claude: ย้ายยาแนวระเบียง→ห้องน้ำ)".
- 2026-12-17: owner: "ใส่ loading ให้ด้วยเวลาต้องรอรูป" → "แปลน, รูปถ่าย". Spinner on plan pictures (`.planImg`) and on the photo in the unit page (`.ibvImg`, first load and while the next photo preloads via `data-want`).
- 2026-12-17: contractor app: the job buttons when choosing several rooms, and the progress line's job filter, now show the category, e.g. "ยาแนว (ระเบียง)" vs "ยาแนว (ห้องน้ำ)" (cause of the 12-16 wrong pick).
- 2026-12-19: owner asked why the contractor app shows "#1 #0" for a team with many jobs. Team goi had built-in items 0, 1, 16 (CS app ITEMS), which crew.js named only from items_extra. crew.js now has ITEMS (keep in step with index.html) and honours groups.inames.
- 2026-12-19: contractor app English mode (menu: ภาษา ไทย/English); UI, job and category names in English. Owner had not yet answered whether join requests should go to private Telegram (works now: link via "+ รับที่ Telegram ของฉัน") or private LINE (costs messages).
- 2026-12-19: contractor app: printable checklist per floor (🖨️ พิมพ์ on the floor screen).
- 2026-12-19: owner "แก้ให้เพิ่มช่างเป็นงานระบบ … ระบบน้ำ ไฟ ประปา แอร์" → picked "เลือกตามระบบ": a team can tick ไฟฟ้า / ประปา/สุขภัณฑ์ / แอร์ (`trs` on settings/crews team) and gets every visible item of that trade in every category (crew.js `tradeItems`, DEFTR copy; hidden items and hidden categories left out).
- 2026-12-19: owner on the "รายการที่ลบไว้ (กดเพื่อคืน)" list at the bottom of every unit ("แก้ไขให้มันเป็นปกติ… ต้องไปแสดงที่หน้าของ cs"): removed from the unit page; restore stays in the unit-types sheet.
- 2026-12-19: print checklist: per floor and per room ("มีรายห้อง กับ รายชั้น"), paper A4/A3 and portrait/landscape ("แนวตั้งแนวนอน จัดเรียงให้เหมาะสม"): floor rooms split into side-by-side tables when the paper is wide enough.
- 2026-12-19: owner wants join requests in their private chat with the bot ("ส่งส่วนตัวสิ ไม่ใช่ส่งเข้ากลุ่ม กลุ่มปิดเสียงไว้", "ไม่ทำรูปพังนะ"): no group linking (group messages stay ignored by crewtg, photo flow untouched); the CS crew sheet shows the bot's @name (GET /api/tgadm `name` from getMe).
- 2026-12-19: owner: two bots ("บอทที่อยู่ในกลุ่มทำหน้าที่เก็บรูป / บอทตัวเดิมที่ไม่ได้อยู่ในกลุ่ม ทำหน้าที่ส่ง alert ต่างๆ เช่น มีคนขอเข้าร่วม"). Code today has one token (TG_BOT_TOKEN = photo bot); a second alert-bot token is needed. Open, see open-items.
- 2026-12-19: heat ("แก้เรื่องกินพลังงานด้วย มีคนบ่นว่าร้อนเวลาใช้งานนานๆ"): measured live CS idle ≈ 0 CPU, one sync redraw ≈ 300 ms at 4× throttle; peak ~8 saves/min (audit). Contractor LIFF pulled all its data and redrew the whole screen on every save anywhere and kept its socket open while hidden. Now: one pull per 20 s at most, no redraw when the data is unchanged, socket closed while hidden (liff.html `pull`, `load`, `live`).
- 2026-12-19: owner "ไฟฟ้า ประปา แอร์เราเพิ่มมาทำไม มันไม่ได้แสดงรายการขึ้นมาเลย … งานไฟฟ้ามีอะไรบ้าง ใส่ลงมา ตั้งแต่ทางเข้ายันระเบียง": server already returned them (live: el 14, pl 9, ac 3 items); the CS team sheet now lists, under each ticked system, its items category by category in unit-page order (`trList` in `crewAdmSheet`, `[data-crtl]`).
- 2026-12-19: owner "เวลาช่างเข้าลงบันทึกถ้ายังไม่ตรวจ ให้ขึ้นไปเลยว่ายังไม่ติดตั้ง": a contractor problem entry (`/api/crew/set` v "p") on an item still "-" saves it as "w" in r2 (crew.js `toW`; built-in in `b`, custom in `e`); other statuses stay.
- 2026-12-19: HOTFIX f058bb82: contractor app "ไม่แสดงข้อมูล / เปลี่ยนทีมไม่สำเร็จ / เน็ตไม่ดี": systems teams (trs) made /api/crew/data bind 260+ values; D1 allows 100 per query (local tests do not enforce it). crew.js `inChunks` splits id lists by 90; r2 reads `$.e` whole and filters in JS.
- 2026-12-19: test server enforces D1's 100 bound values (`strictD1` in src/index.js under CREW_TEST); backend test loads a team with el+pl+ac. Owner: "ห้ามมีปัญหาเด็ดขาด ไม่ใช้ over จนเกิดเหตุการณ์แบบนี้".
- 2026-12-19: CS back button never leaves the app ("กดกลับได้ back ได้โดยไม่ออกแอพ cs"): guard history entry `gBack` (re-set after each back and on first tap); back closes viewer → sheet → unit → map.
- 2026-12-19: new-version bar ("แตะอัพเดต จะหายไปหากไม่กดใน 5วิ และ ให้กลับมาหน้าเดิมได้ด้วย"): hides after 5 s (again at most every 30 min); tap saves view/unit/item/scroll in sessionStorage `gsBack` (`verGo`) and `verBack` reopens them.
- 2026-12-19: contractor app admin "ทุกทีม" team (`k:"*"`, every team's items merged) in the team switcher; backend test. Owner: "อย่างของ admin ทำไมไม่เห็นทุกอย่าง".
- 2026-12-19: owner "แก้เรื่องอัพรูปช้า": `flush1` uploads up to 3 photos at once (staged walk photos in parallel; Telegram uploads still one by one, about 20/min per group); a flush() call during a run re-reads IndexedDB so a bulk drop's later photos join (`UPBG.poke`). Frontend test checks two uploads in flight. Background upload when the app is closed: not done (iOS cannot; Android needs Background Sync).
- 2026-12-19: contractor app: print checklist removed (owner "เอาเรื่องพิมพ์ของช่างออกไปก่อน"; LINE's browser ignores print()).
- 2026-12-19: CS room photo gallery for admins replaces room check D: usual chips + popup; "เพิ่มบันทึก / รูป" opens the unit's photos (inbox + already used, tagged by item), numbered multi-pick, delete, door photo kept (`skipDoor:false`). Mockup C sent; owner: "ลองดูก่อน … เห็นแค่แอดมิน".
- 2026-12-19: owner sent a GPT design for the contractor floor screen (navy hero card with done/total, floor + job selects, status filter tabs, coloured room grid); mockup made on test data. Owner: "เอาตามเดิมก่อน อันนี้แค่ถาม": keep the current contractor app; do not build it unless asked.
- 2026-12-19: contractor app: a redraw keeps each `.chips` row's horizontal scroll (`show()` wraps `show0()`); owner "กดแล้วมันรีเซ็ตหน้า ทำให้มันเลื่อนไปอันแรก". English mode says "All teams" for the `*` team (`tmN`); English audit found no other app-text leaks (only user data and the native "ไทย" language button). Top-right count reads "ห้องเสร็จ · ชั้น N · ต้องแก้ M" instead of "เสร็จในชั้นนี้" (owner: "ใช้คำแปลก").
- 2026-12-19: CS unit page: admins tap a status count (`.cnt` buttons `data-cf`, state `UF={k,c}`) to see only that state's chips; second tap shows all. Owner "เพิ่มปุ่มให้เป็น filter". Non-admins still see plain counts.
- 2026-12-19: owner: the "ขั้นตอน CS" box (`csBlock`) wastes space, could go to the bottom. Mockups A (one slim row), B (stage under the unit number in the sticky header, record + history at the bottom by prev/next), C (stage under the number, tap opens a popup) sent; waiting for the pick (open-items).
- 2026-12-19: owner picked mockup C ("เอา c บน"): for admins the CS step shows under the unit number in the sticky header (`csHead`, `#csOpen`, ⏰ when a customer item is due); a tap opens `csBlock` in a popup (`csPop`, `sheet.dataset.cspop`; `csPopSync` redraws it on renderUnit). Non-admins keep the step box on the page. Tests reach it through `csBox`/`csAdd` helpers.
- 2026-12-19: CS: opening an item clears its contractor NEW for the rest of the visit (`crewSeeItem`, `CREWK.seen`); owner "เข้าดูแล้ว ต้องเอา noti ออก".
- 2026-12-19: CS room gallery: the form shows one "🖼️ รูปของห้อง" tile with the pick count as a badge, no thumbnails (owner "เอารูปที่ขึ้นมาออก ตัวเลขขึ้นบน"). The defect/note edit form has the tile too (`RG.ed`, `rgRow(i,ed)`, `rgTake(...,ed)`; owner "แก้ไขเพิ่มรูปก็หาย"). Deleting a record, or a photo off one, gives the photos back to the unit inbox (`rgBack`, inbox doc `back:1`) unless another record still has them (owner "ลบประวัติ…ต้องคืนรูป"). Admins only.
- 2026-12-19: owner asked to show the walk photos at the top of the item popup instead of on the unit page; mockups A (thumb strip) / B (big photo + strip) sent, waiting for the pick.
- 2026-12-19: owner picked B for walk photos ("B รอ deploy พร้อมกัน"): phone admins see only the photo strip + a slim bar (counter, tags, ⋯ menu) on the unit page (`.ibv.cmp`); the item popup draws the full viewer on top (`#sheet .ibv.ibvSh`, `ibvTop` in `itemSheet`; one `#ibvU` at a time, `closeSheet` → `renderUnit` brings the page strip back). PC (owner "ของ pc… ไม่มีป๊อปอัพขึ้นมาบังรูป"): with walk photos open, the docked popup covers the unit panel instead of the photo (`posDock`, class `ovU`, `--dw`).
- 2026-12-19: shipped 04f7c21 + walk-photo popup commit, Version 3cf849a2.
- 2026-12-19: "เหมือนห้อง" button had no gap under the 44px admin count pills (owner "ติดกันเกินไป"): `.cnt+.cpB{margin-top:14px}`.
- 2026-12-19: item popup, phone admins (popups opened from a unit, class `.car`): swipe anywhere to go to the previous/next item (owner "อยากเพิ่มสไลด์ซ้ายขวา ใช้แทนกดเลื่อน…สมูท"). Title centred, previous item faded on the left and next half on the right (`.shGh.l/.r`), ‹ › hidden; content follows the finger (`--sx`, `.swp`), past 25% or a flick slides on, else springs back (`.swa`); the walk photo and ✕ stay still; a swipe never presses the button it starts on. Photo strips, text boxes, chip rows keep their own gestures (`SWX`). The walk photo is now above the title (owner "เอาหัวข้อลงมาล่างรูป ให้รูปอยู่บน").
- 2026-12-19: owner "ของช่าง หัวข้อมันเยอะเกิน": contractor room list mockups A (compact rows), B ("ยังไม่เสร็จ" tab first, recommended), C (folded categories) sent on test data; waiting for the pick.
- 2026-12-19: contractor app: room list B (tabs not done / done / all, grouped cards) and job filter A (one button → grouped sheet) built; contractor test covers both.
- 2026-12-19: shipped 7199f94, Version 56ae4446.
- 2026-12-20 · Shipped [3f2e6a9](https://github.com/l3oytoys/grand-solaire-cs/commit/3f2e6a90591a5db976fb20b640f98534474e88ef) as Worker ee26a16f-f2fe-481e-aad7-a3d50d827b5e (100%). LINE now persists built-in statuses in r2.b on save/edit/undo and guards unsaved text or photos on tab/item changes. Full tests gave 4 PASS. Verified live LIFF HTML. Matched five floor 8 basin completions to unedited crew notes with no superseding updates. Corrected just those statuses and removed the stale numeric e keys. Confirmed five audit rows, all other fields preserved, and 5/53 completed on that floor for bathroom 1 basins · [crew-app](crew-app.md)
- 2026-12-20 · Owner chose CS-issued contractor IDs and mandatory first password change. Shipped [9f6ff36](https://github.com/l3oytoys/grand-solaire-cs/commit/9f6ff36f10ae0ac17d19397edfc737e940e59b21) as Worker 10092840-8c1c-4c32-bdd4-fb14de8b2716 at /crew. Created separate D1 account and session tables. Kept /liff and matched combined room keys with CS. Four suites passed. Verified both live sign-in languages with no LINE requests, legacy routes and anonymous access restrictions. Tested account provisioning, password changes, saving, media, disconnected saves and resets on local D1. No production accounts provisioned during release · [crew-app](crew-app.md)
- 2026-12-20 · Fixed CS treating legacy contractor "0" basin notes as removed. Normalize built-in IDs on reads and contractor writes. Recorded the admin-only labels and per-person correction design · [crew-app](crew-app.md)
- 2026-12-20: pulled 5 GPT commits (crew web /crew, r2.b statuses, ID 0 fix); live = a76f7ab. Per-person rights mockups sent (admin A/B, contractor move flow); waiting · [open-items](open-items.md)
- 2026-12-20 · Saved [current handoff](handoff.md) and [portable crew prototype](../prototypes/crew-preview/README.md). Synthetic mobile test passed for reassignment, receiving team, admin and dark mode. Live build still 159n8bld5s4 (a76f7ab). No deploy or live data changes. Admin A/B and move rules still pending.
- 2026-12-20: owner picked A for per-person rights. Built labels (หัวหน้างาน/ทีมงาน, CS only), rights view/save/move enforced on the server, and moving a fix item to another team (note with mv; latest move decides the team) · [crew-app](crew-app.md)
- 2026-12-20: shipped per-person rights + fix move as Worker ba70a6ce (merge c1f0bfd); full suite 4 PASS before the merge (merge added only notes/prototype). Live: liff and /crew carry the new code, CS team sheet shows 10 rows with rights pills, no page errors; /api/crew/move answers 401 without login · [handoff](handoff.md)
- 2026-12-20: per-person floors (crew `fl`, CS 🏢 button) shipped as Worker aff90b59 (eb53d85), 4 PASS; live CS team sheet shows the 🏢 button on every row, no page errors · [crew-app](crew-app.md)
- 2026-12-20 กันย้ายงานซ้อน: `cur` + lock `_config/mv|k|i` → 409; LIFF reloads with toast. Asked owner which Easy parts to bring into /crew.
- 2026-12-20 ส่ง mockup Easy บน /crew ให้เจ้าของเลือก: A หน้าตาครีม/ทองอย่างเดียว, B หน้าตาครีม/ทอง + การ์ดภาพรวม + งานแก้รายชั้น + พิมพ์ A4 (scratch mk10, ข้อมูลทดสอบ)
- 2026-12-20 /crew แบบ B ขึ้นระบบ: หน้าตา Easy + การ์ดภาพรวม + งานแก้รายชั้น; ส่ง mockup พิมพ์ (รายงาน, ใบตรวจหน้างาน A ตาราง / B กล่องต่อห้อง) รอเลือก
- 2026-12-20 /crew ใช้โลโก้จริง /gs-logo.png บนกรอบเข้ม แทนรูปตึกที่วาด
- 2026-12-20 เจ้าของขอให้ตั้งตัวเองเป็นแอดมินแอปช่าง: บัญชี LINE ชื่อ ae เป็น ★ แอดมินอยู่แล้ว ไม่ได้แก้ข้อมูล; ส่ง mockup หน้าทีมช่างแบบ GPT (รายคน, ตั้งค่างานรายคน ไม่แสดง/ดูได้/ทำงานนี้ ต่อทีม, ไม่มีย้ายงาน) รอเลือก (scratch mk12)
- 2026-12-20: CS item popup: the phone swipe between items is removed; ‹ › buttons (#shPrev/#shNext) are back on phones (owner "เอาปุ่ม ถัดไป ก่อนหน้า กลับมา swipe ไม่ถูกใจ").
- 2026-12-20: contractor team page (GPT-style, owner "ทำตามนี้เลย"): CS tabs people / teams and items / waiting, a per-person editor (label, floors, per team hidden/view/work, view every team, admin); server work per team (tms/ro/all) replaces rt rights; fix-item moves removed. Review fixes: wcBack tab, fix ownership check for LINE too, Telegram buttons keep ro right.
- 2026-12-21: owner decision: stop LINE for contractors, use /crew installed as an app (see open-items). Live check: CS login fine; crew_accounts empty.
- 2026-12-21: /crew installs as its own app "GS ช่าง": manifest scoped to /crew, cream/gold icons, apple-mobile-web-app tags.
- 2026-12-21: /crew print: one button in the top bar picks room report, floor check sheet (landscape, items as columns) or item check sheet; grey current status optional.
- 2026-12-21: owner: current /crew is not the GPT design, overview stacked on the install page, very slow. Decision "ให้สร้างใหม่เลย": rebuild /crew as its own page from the Easy prototype, LINE left as is.
- 2026-12-21: /crew rebuilt as its own page in the GPT Easy design (overview, rooms, floors, follow; room sheet with problem/done, multi-room done, print). src/index.js serves public/crew.html as is; LIFF untouched. Full suite 4 PASS.
- 2026-12-21 · [Crew gap review](crew-gap-review.md) against 8b8bdc3. Read-only D1 team coverage check, isolated phone filter reproduction and SQLite save test. Recheck open tickets, overlapping or missing team scope and room counts on the rebuild. Docs only, no production writes or deploy.
- 2026-12-21: owner "ปิดใบงานเองเลย": a contractor done closes the point's open CS tickets; deleting the done note or switching it to a problem reopens them (crew.js closeOpen/reopen).
- 2026-12-21: web IDs for LINE contractors (one button in CS, linked to the same member) and ID changes in CS and /crew.
- 2026-12-21: /crew offline saves (IndexedDB queue, cid so a resend makes no second note) and room/floor plans. Full suite 4 PASS.
- 2026-12-21: /crew English toggle (menu and sign-in page, per phone). Thai text unchanged. Full suite 4 PASS.
- 2026-12-21: owner: /crew still confusing in real use (no % with unchecked, "ยังไม่ตรวจ" opens the install tab, "points", how to correct, accounts). Wrote [crew-redesign](crew-redesign.md): pain points, causes, one status vocabulary with CS, 3-tab structure, flows F1–F9, 5 questions. No code change.
- 2026-12-21: owner plan (12 groups): group 03 paused, CS changes one part at a time; usage facts added to crew-redesign §11.
- 2026-12-21: owner explained site reality (POY/MOTI sides by floor, MOTI electrical whole building, team goi, materials by container, cabinet-waits-for-mirror). Decided: responsibility first, then crew app; fixes need due dates. crew-redesign §12.
- 2026-12-21 · [Walk preview](../prototypes/walk/README.md) uses the project floor, unit and type structure. Tested local-only interactions and printing. No production deployment.
- 2026-12-21: owner: no due dates yet (until customers start); responsibility = which team owns the floor; must handle a contractor walking away (our team takes over). GPT walk prototype does not meet the need.
- 2026-12-21: owner: KOB/KAE are CS inspectors; POY/MOTI alternate every 2 floors to 59; no takeover button, just add the team that comes to install (e.g. goi); list of what the GPT prototype lacks (crew-redesign §13).
- 2026-12-21: real-use review (live CS read-only, /crew, audit): inspector pace 5–25 rooms/day, ~35 taps per room; misleading "2,528/2,528 checked"; 56k px fix list; no presence. Proposed loop: crew reports → CS verifies only changes (crew-redesign §14).
- 2026-12-21: owner: no "waiting for confirmation" step; contractor done is final.
- 2026-12-21: ส่ง mockup ทิศทางใหม่ของแอปช่าง (ตาม wiki/crew-redesign.md: ช่างกดเสร็จ = จบ, ทีมตามชั้น, คนที่กำลังทำงาน, งานเดียวทั้งชั้นเลือกหลายห้อง, เหตุผลติดปัญหา) รอเจ้าของเลือก
- 2026-12-21: เจ้าของ: ไม่ต้องมีป้าย "ทีมผู้ติดตั้งต่อ" ในการ์ดชั้น (เหลือฝ่าย POY/MOTI + ผู้ตรวจ) เอาออกจาก mockup แล้ว
- 2026-12-21: เจ้าของ: drawer ต้องเก็บปุ่ม ✕ ไว้ (ชินมือ) ใส่ใน mockup แล้ว
- 2026-12-21: เจ้าของ: ไม่ต้องมีป้ายผู้ตรวจในการ์ดชั้น เอาออกจาก mockup แล้ว
- 2026-12-21: เจ้าของเลือก "กำลังทำงาน" จากงานที่ลงภายใน 15 นาที (audit) ไม่มีสัญญาณจากแอป
- 2026-12-21: เจ้าของ: ปุ่มเหตุผลติดปัญหาเลิกใช้เส้นประ เรียงตามความบ่อยแทน
- 2026-12-21: แอปช่างหน้าใหม่ (สรุป/ผังชั้น/งานแก้, ห้องแบบ CS, เสร็จแตะเดียว, ติดปัญหาเลือกเหตุผล, ยกเลิกที่ลง, เสร็จทั้งโซน, งานเดียวหลายห้อง, กำลังทำงาน 15 นาที) เปิดให้แอดมินช่างก่อน คนอื่นยังเห็นหน้าเดิม ดู wiki/crew-app.md
- 2026-12-21: เจ้าของ: ป้ายฝ่าย MOTI สีแดง POY สีน้ำเงิน ให้เข้าธีม (ใช้สีเดียวกับ CS --tPOY/--tMOTI แบบพื้นจาง)
- 2026-12-21: แอปช่างหน้าใหม่ (แอดมินก่อน): ค้นหาได้ทุกอย่าง (ห้อง งาน โซน ข้อความ CS/ช่าง เหตุผล คน), ปุ่มโทนสีย้ายเข้าเมนู, เลือกหลายห้อง/เลือกทั้งโซน ตั้ง ยังไม่ติดตั้ง หรือ เสร็จ, หน้างานที่ยังไม่ตรวจมี เสร็จ/ยังไม่ติดตั้ง/ติดปัญหา, animation + ปัดเปลี่ยนห้อง/งาน, หน้าไม่เด้ง, แถบชั้นจางขอบ
- 2026-12-21: เจ้าของ (รอบถัดไป): หน้าห้องเปิดเต็มจอ มีปุ่มย้อนกลับพร้อม animation, drawer ใช้เฉพาะหน้าเช็คงาน ไม่ซ้อนกัน; ประวัติของทีม (หน้า logs เดิม) และส่วนแก้ไขหายไปในหน้าใหม่ ต้องเอากลับ; ถามว่าแอดมินช่างไม่มีระบบจัดการหรือ (ตอนนี้จัดการที่ CS → ทีมช่าง)
- 2026-12-21: แอปช่างหน้าใหม่: เอาปุ่ม "แก้ไข" บันทึกกลับ (หน้าห้องมี "ประวัติห้องนี้" + หน้างาน), รูปของทุกบันทึกขึ้นในหน้าห้องและหน้างาน แตะดูรูปใหญ่ได้
- 2026-12-21: แอปช่างหน้าใหม่: ปุ่มย้อนกลับของมือถือถอยทีละขั้น (ฟอร์ม → งาน → ห้อง → ค้นหา → ปิด) ไม่ปิดทีเดียว, ลาก drawer ลงแล้วเลื่อนตามนิ้ว ปล่อยสั้นเด้งกลับ ปล่อยยาวเลื่อนปิด; เจ้าของถาม: ช่างกด back แล้วไม่ควรไปหน้า CS ทำ URL แยกได้ไหม (รอตัดสินใจ)
- 2026-12-21: เจ้าของ: "เหมือนยิ่งทำยิ่งลืม" → เพิ่ม crew-redesign.md §15 รายการทุกอย่างที่หน้าเดิมทำได้ เช็คก่อนขึ้นเว็บทุกครั้ง; ภาษา/โทนสีในเมนูให้เป็นสวิตช์
- 2026-12-21: URL แยกให้ช่าง https://gs-crew.aehome.workers.dev/crew (worker gs-crew ใน crew-site/ ส่งต่อเฉพาะหน้าช่างไป cs ผ่าน service binding ทางอื่นเด้งไป /crew) CS ให้ลิงก์ใหม่ในบัญชีเว็บช่าง; หน้าใหม่: แท็บ ประวัติ ทั้งทีม (กรองชั้น หมวด คน), จำหน้าล่าสุดแยกแต่ละคน
- 2026-12-21: เจ้าของ "เด้งไปที่ใหม่": cs.aehome.workers.dev/crew เด้งไป https://gs-crew.aehome.workers.dev/crew
- 2026-12-21: เจ้าของ: งานยังไม่ติดตั้งจะลงบันทึก/เพิ่มรูปแล้วกลายเป็นเสร็จ → เพิ่มปุ่ม "ลงบันทึก / เพิ่มรูป" (สถานะไม่เปลี่ยน) และเปลี่ยนชื่อปุ่มเดิมเป็น "เสร็จ พร้อมรูป"; ถาม indicator งานที่ช่างแค่ประกอบไว้ยังไม่ติดตั้งจริง (รอตัดสินใจ)
- 2026-12-21: เจ้าของเลือก "สถานะใหม่ใน CS" สำหรับงานที่ช่างประกอบไว้ยังไม่ติดตั้งจริง และอยากเห็นว่าเข้าห้องแล้ว (แบบ badge แชทใน LIFF) → ส่งภาพตัวอย่าง: ชื่อ "กำลังติดตั้ง" สีม่วง, แบบ A ตัวเลขบันทึก / แบบ B ใครเข้าล่าสุด+เวลา, กล่องเข้าห้องนี้แล้วในหน้าห้อง; รอเลือก
- 2026-12-21 · [Walk quick entry](../prototypes/walk/README.md) local preview only. Tested two-room notes without changing completion, one-room finish/undo, required reason, history after reload, 320 px reduced motion and original room/print flows.
- 2026-12-21 · [Walk zones](../prototypes/walk/README.md) visual zone picker, one-at-a-time remaining checks and unified work names across repeated locations. Verified independent results, skips, undo, 55 basin print rows on floor 10, and 320/390/1366 px previews. Prototype only.
- 2026-12-21 · เจ้าของทักเรื่องกดหลายครั้งและหลุดเจตนาหน้างาน ทดลองเฉพาะหน้า Walk ที่เปิดอยู่ กดเสร็จจากตำแหน่งหรือทั้งกลุ่มในห้องเดียว 1 แตะ ย้อนกลับได้ เว้นงานแก้และติดปัญหา ทดสอบ 320/390/1366 px ด้วย prototypes/walk/one-tap.cjs ไม่มีการเปลี่ยน CS หรือเว็บช่างจริง ไม่ได้ตัดสินแทนเรื่องป้ายสถานะงานประกอบ
- 2026-12-21 เจ้าของ: หน้าใหม่ยังเน้นงานแก้ ให้รื้อโครงสร้าง; ส่ง mockup โครงเน้นงานติดตั้ง (mk4) รอเลือก
- 2026-12-21 · [ทบทวนหน้างาน](field-review.md) เทียบเว็บช่างกับ Git ทดสอบตัวเลือกบนมือถือจำลอง อ่านโค้ด CS และนับขอบเขตทีมจาก D1 แบบอ่านอย่างเดียว พบเลือกเกินที่เห็นและเหตุการณ์บันทึกปนกับปัญหา งานเอกสารเท่านั้น รอเลือกแบบติดตั้ง
- 2026-12-21 เจ้าของ: "พอมางานติดตั้ง ก็ลืมงานแก้ไข" ปรับ mockup ให้งานติดตั้งและงานแก้มีปุ่มของตัวเองและแสดงคู่กัน รอเลือก
- 2026-12-21 เจ้าของ: จุดบนเลขชั้นตลก ขอแบบอื่น; ส่งแบบ A/B แทนจุด รอเลือก; ถามความหมาย "ส่งอัพเดตแยกกัน ไม่ต้องแสดงที่ cs"
- 2026-12-21 เจ้าของเลือกแถบความคืบหน้าเล็กใต้เลขชั้น (แบบ A); ทำโครงเน้นงานติดตั้งคู่งานแก้ลงหน้าใหม่ (แอดมินช่าง) ขึ้นแล้ว (4 PASS)
- 2026-12-21 เจ้าของ: "เด้งให้กดอัพเดต แล้วไม่ทำงาน เอาออกไว้ก่อน" CS ไม่เรียก verCheck แล้ว แถบมีเวอร์ชันใหม่ไม่ขึ้น (ฟังก์ชันยังอยู่)
- 2026-12-21 · รวมสามคอมมิตถึง 367273f แบบ fast-forward ตรวจ /crew ตรงกับเว็บจริงและ npm test ผ่าน 4 ชุด ทดสอบมือถือจำลองยังพบ [ปัญหาเลือกงาน](field-review.md) ข้อ 1–2 ไม่มีการ deploy เพิ่ม
- 2026-12-21 แก้ field-review ข้อ 1–3: เลือกทั้งโซนตามตัวกรอง, เลือกทั้งหมดข้ามห้องที่มีงานแก้, ลงบันทึกเป็นชนิด n ไม่นับเป็นปัญหา
- 2026-12-21 เจ้าของ: เอาแถบความคืบหน้าออกจากปุ่มชั้นแถวบน เหลือเลขชั้นเฉยๆ
- 2026-12-21 เจ้าของ: เอางานแก้และงานติดตั้งออกจากแถบล่าง เหลือ ผังชั้น · สรุป · ประวัติ
- 2026-12-21 ไล่หาบั๊ก "กด popup แล้วออกจากหน้าตรวจห้อง": กดทุกปุ่ม/popup ในห้อง CS มือถือ 43 ปุ่ม และ popup ในห้องหน้าช่าง ไม่พบจุดที่ออกจากห้อง; น่าจะเป็นแถบอัปเดตที่เอาออกแล้ว
- 2026-12-21 เจ้าของ: หน้าใหม่เป็นหน้าหลักทุกคน, สรุปขึ้นก่อน, ปุ่ม back เครื่องไม่ออกจากเว็บ, เอาเปลี่ยนงาน/เลือกทั้งโซนออก, งานในห้องเรียงตาม CS แต่ละแบบห้อง, ประวัติในห้อง/งานย่อไว้, คนกำลังทำงานแสดงที่ป้ายห้อง, popup งานไม่หดแล้ว
- 2026-12-21 เจ้าของ: ระบบจัดการบุคคล "ตัดออกจาก CS" ให้อยู่ในเว็บช่างสำหรับแอดมินช่าง → ส่ง mockup 4 หน้า (คน, ตั้งค่างาน, ทีมและงาน+รออนุมัติ, เพิ่มคน) รอเลือก
- 2026-12-21 จัดการช่างในเว็บช่าง (แอดมินช่าง): คน/ตั้งค่างาน/บัญชีเว็บ, ทีมและงาน, รออนุมัติ; CS ยังมีเมนูทีมช่างไว้จนเจ้าของลองแล้ว
- 2026-12-21 · [แผนมือถือ](mobile-work-plan.md) อ่าน D1 แบบรวม 197 บันทึก พบ 96/111 คู่ใน 15 นาทีเป็นงานเดิมข้ามห้อง เสนอคงชั้นและงานสำหรับช่าง คงห้องสำหรับ CS รอพิจารณา ยังไม่ออกแบบหรือแก้แอป
- 2026-12-21 · [จำลองทั้งชั้น](../prototypes/shift/README.md) ต้นแบบแยก 53 ห้อง 2,795 จุด ทดสอบส่งต่อรูป ย้อนผลรายจุด และเดินงานต่อเนื่อง ผ่าน Chromium 3 ขนาด ไม่มี deploy
- 2026-12-21 · [ลงผลจากผังชั้น](crew-app.md) เพิ่มบันทึก/รูปโดยคงสถานะ ย้อนก่อนส่ง ตรวจใบงานและไทป์บนเซิร์ฟเวอร์ ผ่าน npm test 4 ชุดระหว่างพัฒนา หลังปรับคิวข้ามแท็บและกล้องรัน browser crew กับ lint ซ้ำผ่าน ทดลอง 53 ห้อง 10 แตะ 10 ห้องหลังเลือกงาน จอ 320/390/1280 และสองแท็บยกเลิกไม่ส่งซ้ำ ยังไม่ deploy ให้ทดสอบชุดเต็มอีกครั้งก่อนขึ้นระบบ
- 2026-12-21 · [CS ถึงช่าง](../prototypes/site/README.md) สร้างแบบทดลองจากโครง 2,528 ห้อง ทดสอบ Playwright, axe-core และทำบอร์ดด้วย Inkscape ทดสอบแจ้งพร้อมรูป เปลี่ยนทีม ปิด เปิดกลับ คงรูป พิมพ์ และส่งมอบจำลอง ไม่มีการปรับเว็บจริง

## 2026-12-22 · gs-crew

[ทดลอง gs-crew และ CS แยกเว็บ](../prototypes/studio/README.md) · 22 ธ.ค. 2026 เจ้าของยืนยันว่าเป็นคนละทีม ใช้ public/crew.html เป็นฐานช่าง แยกทางเข้าและชุดข้อมูล ผ่าน Chromium แบบจำลองทั้งชั้น ทีละห้อง ย้อนผล ตรวจทีละจุด และเทียบห้องบนคอม ยังไม่ deploy รอเลือกแบบและยืนยันวิธีบันทึกประกอบไว้แล้วก่อนทดสอบกับบัญชีจริง

## 2026-12-22 · แบบทดลองตามไทป์ห้อง

[แบบทดลองทั้งโครงการ](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ใช้ผลจาก D1 ณ 03:37 น. 2,528 ห้อง 64 ชั้น 29 ไทป์และ 4 ห้องรอไทป์ รวม 137,266 จุด เสนอ 4 ผลหลัก แยก gs-crew เฉพาะทีมตัวอย่าง อัปเดตเฉพาะเครื่อง ผ่าน Chromium ยังไม่ deploy รอเจ้าของเลือกแบบ ตรวจใบแจ้งแก้ที่ไม่ตรงสถานะรายจุดและลองเดินงานจริงก่อนเชื่อมระบบ
- 2026-12-22 เจ้าของ: งานของทีมในจัดการช่างแยกหมวดเป็นรายการ (เลือกงานแบบหน้าใหม่) · LIFF คงเดิม
- 2026-12-22 LIFF: ตัวกรองงานเลือก "ทั้งหมวด" ได้ ดูทั้งชั้นเฉพาะหมวด
- 2026-12-22 LIFF: หน้าห้องกรองตามงาน/หมวดที่เลือก + ปุ่มตัวกรองในห้อง
- 2026-12-22 เจ้าของ: ตัวกรองใน LIFF "ยังไม่ถูก" (ไม่ได้บอกจุด) แล้วสั่งพักไว้ก่อน กลับไปทำ gs-crew
- 2026-12-22 เว็บช่าง: กด ✕ ในงาน/ฟอร์มสถานะ กลับไปเช็คลิสต์ห้อง (เหมือน back) · สถานะกำลังติดตั้ง พักไว้ทำต่อ
- 2026-12-22 เว็บช่าง: สถานะ "กำลังติดตั้ง" (ม่วง) เฉพาะช่าง CS ไม่เปลี่ยน (เก็บเป็นบันทึกช่าง)

## 2026-12-22 · หน้าต่าง CS และ gs-crew

[ปรับหน้าต่างและการเคลื่อนไหว](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 แก้พื้นดำในตัวอย่าง CS ห้อง 1002 เพิ่มไอคอนพื้นที่ ลากแผง ปัดภาพเปลี่ยนห้อง ปรับความชัดใน gs-crew ทั้งสองโหมด ทดสอบใน Chromium แล้ว รอเจ้าของดูแบบและลองบนมือถือจริง ยังไม่ deploy

## 2026-12-22 · สีตามเว็บโครงการ

[สีตามเว็บ Grand Solaire](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับต้นแบบ CS และ gs-crew ตาม CSS ของ www.grandsolaire.com ใช้ทอง #A8885B ชาร์โคล #222222 ขาว #FFFFFF แยกสีสถานะงาน ตรวจสีปุ่ม พื้นแผง และเมนูที่เรนเดอร์ใน Chromium แล้ว รอดูบนมือถือจริงและให้เจ้าของเลือกแบบ ยังไม่ deploy

- 2026-12-22 เจ้าของ "นับด้วย" + "แสดงหน้า cs ด้วย": สรุป/ผังชั้นเว็บช่างนับกำลังติดตั้ง · CS มีป้ายม่วง "ช่างกำลังติดตั้ง" ที่รายการและหน้ารายการ สถานะ CS คงเดิม
- 2026-12-22 เว็บช่าง งานเดียวทั้งชั้น: ตัดข้อความรก เพิ่มปุ่ม ⋯ เลือกสถานะอื่นและลงบันทึก

## 2026-12-22 · สองธีมสำหรับทั้ง CS และช่าง

[Light และ Dark แยกตามแอป](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 เปิดตามเครื่องครั้งแรก สลับจากหัวเว็บได้ทั้ง CS และ gs-crew จำค่าแยกในเครื่อง ปรับสีปุ่ม พื้นแผง ภาพ และตาราง ทดสอบ Chromium ผ่าน ยังไม่ deploy รอประเมินบนมือถือจริงและให้เจ้าของเลือกแบบ
- 2026-12-22 เว็บช่าง: back ของ Android ในใบงานเด้งไปผังชั้น (วิดีโอเจ้าของ) สาเหตุ dialog รับ back เองไม่ผ่าน history แก้แล้ว ถอยทีละขั้น
- 2026-12-22 CS: เพิ่มป้าย "ช่างติดปัญหา" ค้างที่รายการ แยกบันทึกความคืบหน้าจาก LINE ออก และขึ้นที่งานเสร็จถ้าช่างแจ้งหลัง CS ตรวจ

## 2026-12-22 · ปรับหน้าห้องและงานทั้งชั้นใน Atlas

[ต้นแบบ CS และ gs-crew รอบเลือกชั้นแล้วเห็นห้อง](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับการชี้ กด เลือก และใช้คีย์บอร์ดทั้งสองธีม ช่างกรองงานยังไม่เสร็จและย้อนผลรายจุดได้ ทดสอบ Chromium ด้วย check.cjs, panels.cjs และ hover.cjs ใน prototypes/atlas ใช้สำเนาเดิม 03:37 น. บันทึกในเครื่องเท่านั้น ยังไม่ deploy รอเจ้าของลองบนมือถือจริงก่อนนำไปใช้
- 2026-12-22 เจ้าของ "เอาออกเลย" "แยกกันโดยสิ้นเชิง แต่ข้อมูลใช้ร่วมกัน": เอาเมนูทีมช่างออกจาก CS ย้ายการรับคำขอทาง Telegram ไปเว็บช่าง (รออนุมัติ) บอทยังผูกกับโดเมน CS

- 2026-12-22 ต้นแบบผังชั้นช่างหน้าเดียวอยู่ใน [prototypes/atlas](../prototypes/atlas/README.md) เปิด gs-crew-simple.html เลือกชั้นและงาน กางแถวห้องเพื่อดูและแก้ทีละจุด เก็บสรุป ประวัติ และเลือกหลายห้องไว้ในเครื่องมือ ใช้ข้อมูลสำเนาของทีมและบันทึกผลในเครื่อง รอเจ้าของลองบนมือถือก่อนนำขึ้นเว็บจริง
- 2026-12-22 CS ผังชั้น: เครื่องหมาย ! ที่ห้องที่ช่างติดปัญหา + ตัวกรอง "ช่างติดปัญหา"
- 2026-12-22 ตรวจ UI/UX ทั้ง CS และเว็บช่าง ผลอยู่ใน [ui-audit](ui-audit.md) ส่งร่างแผนผัง CS แบบ A และ B รอเจ้าของเลือก

- 22 ธ.ค. 2026 เพิ่มกำลังติดตั้งใน LINE LIFF โดยใช้ผลรายจุด g เดิมของ API ช่าง ฐานจริงปรับหัวบันทึกแจ้งปัญหาที่ระบุว่าประกอบตู้เรียบร้อย 55 รายการใน 55 ห้องด้วย migrations/2026-12-22-crew-assembly.sql ตรวจจำนวนใน audit แล้ว คงข้อความ รูป ผู้เขียน เวลา และผลตรวจ CS ตามเดิม เวลาดูงานปัจจุบันให้ยึดบันทึกสถานะล่าสุดของจุดนั้นและผลตรวจห้อง

- เผยแพร่ /liff แล้ว รุ่น f91202e4-504e-413d-a76d-6e29270ce935 ตรวจหน้าออนไลน์และทดสอบการบันทึกใน Chromium ด้วยบัญชีทดสอบ LINE ผ่าน ชุด frontend รอบสุดท้ายใช้ฟอนต์ของโครงการแทน CDN ในเบราว์เซอร์ทดสอบ

- 2026-12-22 เจ้าของเลือก "เอาแผนผังแบบ A": แผนผัง CS ใหม่ เลือกชั้น → การ์ดห้อง + ปุ่มกรอง; แก้ปุ่มทับกันในหน้ารายการ หัวเว็บมือถือ และสีอ่านยากทั้ง CS และเว็บช่าง
- 2026-12-22 "กำลังติดตั้ง" ครบทุกจุดของช่างทั้งเว็บและ LINE: แก้บันทึก งานต้องแก้ เลือกหลายห้อง ประวัติ · ส่งแบบร่างจัดหน้าแจ้งสถานะช่าง A (ปุ่มแตะเดียว) / B (เลือกแล้วบันทึกพร้อมรูป) รอเลือก
- 2026-12-22 เจ้าของ "ไม่ต้องแสดง poy moti ทุกห้อง": เอาป้ายทีมออกจากการ์ดผังและรายการงานค้างใน CS
- 2026-12-22 เว็บช่าง: คอมมีปุ่ม ‹ › และ "เลือกชั้น"; เปิดประวัติแล้วเลื่อนขึ้นมาเห็น; เปิดงานจากแท็บประวัติแล้วปิด/บันทึกกลับหน้าประวัติ; ใช้คำสถานะชุดเดียวกัน · รายการที่ยังไม่ตรงกัน 6 ข้ออยู่ใน ui-audit.md รอเจ้าของเลือก
- 2026-12-22 ไล่ดูภาพทุกหน้า CS + เว็บช่าง (มือถือ/คอม สว่าง/มืด) แก้ความรกและการจัดเรียง: ป้ายตัวเลขสั้นลง ไอคอนแทนอีโมจิ วงความคืบหน้า ลำดับสีตรงกับแถบ รายชื่องานชิดซ้าย (ui-audit.md)
- 2026-12-22 เจ้าของขอบังคับเปิดเว็บช่างนอก LINE และชวนติดตั้งแอป: ส่งแบบร่าง 3 จอ ยังไม่ทำจริง (open-items.md)
- 2026-12-22 เว็บช่าง: เปิดจาก LINE แล้วเด้งไปเบราว์เซอร์ + ชวนติดตั้งแอป เฉพาะแอดมินช่างก่อน (เจ้าของ "ให้admin ทดลองก่อน") รอผลลองบน Android/iPhone จริง

- 22 ธ.ค. 2026 เจ้าของให้เปลี่ยนประวัติช่างจาก LINE ทุกบันทึกที่ยังขึ้นแจ้งปัญหาเป็นกำลังติดตั้ง ทำใน D1 จริงด้วย migrations/2026-12-22-line-problems.sql เฉพาะรุ่นข้อมูลถึง audit 30174 ตรวจเทียบทุกฟิลด์และ audit ครบ 90 บันทึก 83 จุด 78 ห้อง รูปแนบ 153 รูป คงข้อความใต้หัวสถานะเดิม รวมทั้งข้อความปัญหาจริง หลังปรับเหลือแจ้งปัญหา 0 บันทึก กำลังติดตั้ง 146 เสร็จ 75 ตัวเลขเป็นประวัติรายบันทึก ระบบใช้สถานะล่าสุดรายจุดร่วมกับผล CS สำหรับผังชั้น การแจ้งปัญหาใหม่ยังใช้ได้ตามปกติ
- 2026-12-22 เจ้าของ "ส่วนกระเบื้อง เอาคืนแบบเดิม": อีกเซสชันคืนใน D1 แล้ว 15:01 (audit who `migration:restore-non-basin-20261222`) ตรวจอ่านอย่างเดียว: กระเบื้อง 36 และยาแนว 70 บันทึก ข้อความตรงกับก่อนย้าย ผลตรวจจุดกระเบื้อง 67 ห้องตรงเดิม ส่วนอ่างและตู้อ่างยังเป็นกำลังติดตั้ง
- 2026-12-22 เจ้าของขอค้นหาทั้งหมดใน CS: ส่งแบบ A/B รอเลือก (open-items.md)

- 22 ธ.ค. 2026 แก้ขอบเขตการย้าย LINE แล้วใน D1 จริง หลัง line-done คืนงานนอกอ่างด้วย restore-non-basin ครบ 106 บันทึกและ 64 ห้อง แล้ว restore-slope คืน 6 ปัญหาที่ลงผิดหมวดใต้ตู้อ่าง รวมข้อความไม่สโลปและไม่ค่อยสโลป 18 บันทึก เจ้าของยืนยันตีกลับทั้ง 7 จุดที่กดเสร็จตามหลังด้วย migrations/2026-12-22-crew-fixes.sql ใช้บันทึกเดิมล่าสุดต่อจุดเป็นใบงาน open พร้อม crewFix และตั้ง r2.e เป็น x จาก 45 รายงาน เหลือ 41 จุด 36 ห้อง เคยเสร็จ 18 รอติดตั้ง 3 ยังไม่ตรวจ 20 ทดสอบ SQL ซ้ำใน SQLite เทียบฐานจริงครบ 440 แถว ห้ามรันการย้ายที่ทำแล้วซ้ำ งานต่อคือแยกยังไม่ติดตั้งออกจากปัญหา เปิดใบงานอัตโนมัติ ตรวจประวัติและเพิ่มรูปบัญชี ยังไม่ deploy โค้ดรอบนี้
- 2026-12-22 เจ้าของ "ตอนนี้ใหม่จากช่างพัง": รูปโปรไฟล์ช่างขยายเต็มแผ่น เพราะ 3541d24 ลบ CSS .crw ไปด้วย คืนสไตล์แล้ว เพิ่มเทสต์ที่มีรูป (traps ข้อ 17)
- 2026-12-22 เจ้าของเลือกค้นหา CS แบบ B กำลังทำ
- 2026-12-22 CS ค้นหาทั้งหมด (แบบ B) + เว็บช่าง: ปิดงานเดียวกลับผังชั้น แถบเลือกหลายห้องไม่ลางแล้ว ส่งแบบ list ของหน้างานเดียวรอเลือก
- 2026-12-22 เว็บช่าง: หน้างานเดียวเป็น list เลือกสถานะเมื่อแตะห้อง ย้อนกลับได้ 5 วินาที เอากล่อง 2 คอลัมน์ออก · fade ที่แถบเลือกชั้นทั้งเว็บช่างและ CS · ส่งแบบคอม PC A/B

- 2026-12-22 Crew web desktop board (owner "B"), old crew screens removed (owner "กลับหน้าเดิมอะ ต้องเอาออกได้แล้วปะ"); fixes by category added to สรุป.
- 2026-12-22 CS new page frame (bottom menu on phones, side menu on PC, unit page option 1), CS installable without Chrome's title bar, back closes drawers downward through CloseWatcher in CS and the crew web, crew job and room lists in CS's order.
- 2026-12-22 Owner asks for one crew job drawer like CS: history must not open over it, every status (installing and problem too) saves at once and then takes a note and photos of its own. Mockups A/B sent.
- 2026-12-22 Owner on the crew job drawer: make the mockup clickable, bring in suggestions from texts already typed, and ติดปัญหา must work exactly like the other statuses (no separate reasons page). Clickable A/B page made; not built in the app yet.
- 2026-12-22 Owner picked crew job drawer A. Built into the crew web for phone and desktop; server lets ติดปัญหา save without text. CS icons `cs-192.png`/`cs-512.png` are force-added because `.gitignore` skips PNG files.
- 2026-12-22 Owner asked for nine crew web IDs (team goi). Made in D1 with audit rows; four are linked to the matching LINE members so their notes carry over.
- 2026-12-22 Owner: crew summary must show each job on each floor, with a print button; the report goes to management, language picked before printing, corporate formats to choose from; split by job, not by room. Two clickable mockups made, nothing built yet.
- 2026-12-22 Shipped 4449211f: CS new frame, installable app, back closes drawers downward, crew order as CS, crew job drawer A. 4 PASS on the same code.
- 2026-12-22 CS รายการ: the item and floor pickers and the arrows line up (they were 2–6 px off) on phone and desktop.
- 2026-12-22 Owner: "ไม่เอา points" (reports and the summary show % and rooms, never counts of points) and "A" (crew summary = list by job or by floor, unfolds). Both mockups changed to rooms; building A into the crew web. The report format is still open.
- 2026-12-22 Crew summary A with the progress report built: by job or floor, rooms not points, ยังไม่ติดตั้ง and ยังไม่ตรวจ apart.
- 2026-12-22 Shipped c977d9a3: crew summary A and the progress report. 4 PASS on the same code; the live page matches the repo.
- 2026-12-22 Owner picked the formal report; asked for new top tiles and no attention box on the dashboard mockup (done, mockup only).
- 2026-12-22 Owner: "ใช้ทางการอย่างเดียว". The print button keeps the formal report only; dashboard and job map are dropped.

- 22 ธ.ค. 2026 รวมโค้ดถึง 2cf3f7c แล้ว คงหน้าลงงานช่างและรายงานพิมพ์ใหม่ไว้ เพิ่มประวัติรายห้อง CS และค้นบันทึกในเว็บช่าง รูปบัญชีและคนลงงาน 15 นาทีล่าสุด เปิดงานแก้อัตโนมัติเมื่อช่างกดติดปัญหา รวมจุดที่เสร็จแล้ว แยกยังไม่ติดตั้งและจดโน้ตออกจากปัญหา ชุดทดสอบ tests/crew-fixes.mjs ผ่านใน Chromium ด้วยบัญชีจำลองทั้งสามช่องทาง เพิ่มตาราง profile_photos บน D1 แล้ว migrations/2026-12-22-line-followup.sql เปิดงานกระจกแตกและเปลี่ยนประกอบตู้ 3 รายการเป็นกำลังติดตั้ง ตรวจย้อนหลังได้ใบงานเปิด 42 จุด 37 ห้อง ตรงกับ x ทุกจุด ยังไม่ deploy รอบนี้ รอทดสอบครบ

- 22 ธ.ค. 2026 เจ้าของยืนยันให้เปิดต้องแก้ไขเพิ่มทั้ง 6 จุด คงหมวดตู้อ่างเดิม ดำเนินการบน D1 แล้วด้วย migrations/2026-12-22-vanity-six.sql ตรวจจำลองซ้ำสองครั้งและเทียบข้อมูลจริงหลังแก้ครบ 420 เอกสาร คงรูป 27 รูป ข้อความเดิม ผู้แจ้ง และเวลา รวมงานแก้ที่ช่างแจ้ง 48 จุด 43 ห้อง ตรงกับสถานะ x ทุกจุด ไม่มีแจ้งปัญหาตกหล่น ห้ามรัน SQL ซ้ำ ทดสอบกดค้างใน LINE ผ่านเมื่อเลื่อนบันทึกมาอยู่ในจอก่อนแตะ รอชุดทดสอบหน้าจอทั้งหมดก่อนเผยแพร่

- 22 ธ.ค. 2026 เพิ่มดัชนี audit_room_key ใน schema.sql และ D1 สำหรับประวัติรายห้อง คู่กับ audit_id เดิม เทียบข้อมูล 3 ห้องก่อนและหลังเพิ่มดัชนีได้ผลตรงกันทุกแถว การอ่านลดจาก 31,541 แถวต่อครั้งเป็น 21–253 แถว เวลาฝั่ง D1 ราว 33–46 ms เหลือ 0.5–4 ms เฉพาะตัวอย่างนี้ ตรวจใบงานเปิดจากช่างได้ 48/48 ในหน้าแรกของแต่ละห้อง จากเดิม 7/48 ใน 300 รายการรวม ยังรอผลทดสอบก่อนปล่อยเว็บ

- 22 ธ.ค. 2026 เผยแพร่จริงแล้ว โค้ด 15ffdbf บน claude/festive-gates-l6jzie รุ่น Cloudflare cs 7d12fd9e-855e-4d20-a393-0ae24385cf84 (100%, build edwlo1dd7c) ครอบคลุม CS, LINE และ gs-crew ผ่านตัวส่งต่อเดิม ตรวจ URL ปกติซ้ำหลังปล่อยพบหน้าใหม่ทั้งสองช่องทาง /api/people ตอบ 401 เมื่อไม่เข้าระบบ ผลทดสอบผ่าน lint:xss, telegram, smoke, backend, frontend และ tests/crew-fixes.mjs ใน Chromium ใช้ฟอนต์โครงการแทน CDN ในการทดสอบหน้าจอ รอแผงเปิดก่อนแตะแยกรูปและเลื่อนประวัติ LINE เข้าจอก่อนกดค้าง ตรวจ D1 หลังปล่อย 48 จุด 43 ห้องตรงกับ x ทั้งหมด รวม 18 จุดเดิมที่เสร็จและงานตู้อ่าง 6 จุดที่อนุมัติเพิ่ม ไม่มีการทดสอบเขียนข้อมูลบนระบบจริงนอกการแก้ที่บันทึกไว้ ไม่ต้องรัน SQL ซ้ำ งานถัดไปหากมีปัญหาให้ตรวจบน LINE ในเครื่องจริงและดูประวัติรายห้อง

- 2026-12-22 Owner: "แก้ให้ไม่ล้นกระดาษด้วย". The report spilled on to extra sheets on Letter and with wide margins. All four prints now shrink to one sheet per page. Also fixed: cream background on the last page, the tall colourless bar in the room report, a heading mark printed on the page before, print mode ending before a late printer draws.

- 2026-12-22 Owner: print button off the summary, systems as a shortcut to tick jobs, profile photo to fill its circle, no white strip at the gesture bar. Built in the crew web and CS.
- 22 ธ.ค. 2026 [ผลตรวจบั๊ก 16 กลุ่ม](crew-bug-review.md) จาก Chromium, D1 ชั่วคราวและ Node รวม 10 สคริปต์ เริ่มแก้เรื่องข้อมูลปนห้องระหว่างอัปโหลดใน LINE คิวออฟไลน์ข้ามบัญชีและคิวหายเมื่อได้ 409 การปิดงานแก้ใหม่จากการเลือกหลายห้อง และการถอนบันทึกเก่าที่ย้อนงานคนอื่น ตรวจฐานจริงเฉพาะยอดรวมแบบอ่านอย่างเดียว งานช่างเปิด 48 จุดตรงเช็กลิสต์ ไม่มีใบช่างเปิดซ้ำ พบงานอื่น 1 จุดมีใบเปิดคู่กับยังไม่ติดตั้ง ยังไม่ยืนยันสาเหตุ งานรอบนี้ตรวจและบันทึกเท่านั้น ไม่มีการแก้แอป ข้อมูลจริง หรือ deploy

- 2026-12-22 Owner: "ทีมลบได้เพิ่มได้". Remove a team in the crew web, with a confirm, blocked while contractors are in it. Next, owner: "แก้บัค ต่อจาก gpt มีบันทึกไว้แล้ว" = crew-bug-review.md, 01 to 07 first.

- 2026-12-22 Owner: "ทำงานต่อ เรื่องแก้บัค ต่อจาก gpt มีบันทึกไว้แล้ว". All 16 groups of [crew-bug-review](crew-bug-review.md) fixed in LINE, the crew web, CS and crew.js, each with its repeat in `tests/crew-bugs.mjs`. No live data was changed.

- 2026-12-22 Live: `2e9aee11` (prints, systems shortcut, photo, bottom bar, team removal) then `0b402829` (16 bug groups). Live pages checked read-only.

- 2026-12-22 Data fix at the owner's ask ("ปรับ 915 เป็นต้องแก้"): room 915, ยาแนวห้องน้ำ (`cmxflt51s066`) `w` → `x`, to match its CS ticket open since 2026-12-16. One audit row, "ae (Claude: 915 ต้องแก้)". No other open ticket disagreed with its point.

- 2026-12-22 Owner: "แก้หน้าสรุปของ cs … ใช้รูปแบบเดียวกันกับ ช่าง ตรงความคืบหน้า". CS summary, its print and Excel read `progOf()`: rooms per job, same numbers as the crew web ([ui-audit](ui-audit.md)).

- 2026-12-22 Owner: photo sorting splits words and photos, the strip shows only sometimes, the big photo cannot be attached; "ไล่จนกว่าจะได้ flow ที่ดีที่สุด เอามาให้ใช้งาน". Admin and user screens merged into one flow ([photo-inbox](photo-inbox.md), "One flow for everyone"). Old split records were not changed. Races found under load and fixed: a used photo dropped from the strip, a tap lost on a repainted strip, a double tap during sending, the read-only message wiped at once.

- 2026-12-22 Owner: "จัดเรียงหน้า cs desktop ใหม่ ทั้งหมด … ขอความมาตรฐานหน่อย … แล้วอย่าทำให้ mobile พัง" (search place, floor numbers on the map, empty top and lost floor/room on รายการ, hamburger, collapsing the sidebar). Mockups A (floor panel always at the left) and B (floor stepper with a pop-up panel) made; waiting for the pick. Desktop (≥901 px) only.

- 2026-12-22 Live: `86abddc9` (CS summary as the crew web, one photo flow). Test lesson: in the crew web wait for `#sheet` to be hidden after ✕ before opening another page; the drawer slides for 240 ms and takes a page opened meanwhile with it.

- 2026-12-22 Owner: "เอาแบบ B". CS on a PC rebuilt: folding side menu, one top bar with one search, floor stepper with a panel, รายการ in its own scrolling box ([ui-devices](ui-devices.md), "layout B"). Phone screens compared before and after: same.

- 2026-12-22 Live: `44ac59e9` (CS desktop layout B). 4 PASS, crew-fixes PASS.
- 2026-12-22 Owner: "แก้แถบขาวการล่าง", "จัดการช่างยังไม่มีรูป". The white strip is Android's gesture bar painted from the manifest, so the manifest now follows the theme (CS and crew). Faces on the people page. Chrome's title bar on CS ("จุดที่ให้แก้เอาออก") came from an install made before the manifest; the owner reinstalled and it is gone.

- 2026-12-22 Live: `cacb4fde` (gesture bar colour, faces on the people page). 4 PASS, crew-fixes PASS.

- 2026-12-22 Owner asked for a way to chase each contractor's work from the crew web: only the job and the rooms to enter, to send on. Two mockups shown (A one sheet of filters with the message, B a list of contractors with rooms to tick), waiting for the pick.

- 2026-12-23 Owner on the contractor send-out: no LINE button, copy is enough ("ส่งเข้าไลน์ไม่ต้อง เพราะมี คัดลอกแล้ว"). Copy and PDF only. A or B still to be picked.

- 2026-12-23 Owner picked B for the contractor send-out and asked for A's POY/MOTI choice in it. Built as the ส่งงาน tab in `/crew` (crew-app.md). Next, by the owner: English mode all English, translation for notes and suggestions in the crew web too.

- 2026-12-23 Shipped: the ส่งงาน tab in `/crew` (version fa6a6930), then languages (version 1bc4d2c0): English has no Thai left in the crew web, LINE and CS; notes and suggestions are translated everywhere (crew-app.md, Languages). The AI quota is no longer counted when the model did not answer.
- 2026-12-23 On the owner's order: one shared first password for the 12 contractor IDs (12 audit rows), a chat message and two install pictures for the contractors.

- 2026-12-23 Shipped: a line icon for every job in the crew web's job picker (owner "ใส่ icon ให้หน่อย มันเยอะดูยาก"; crew-app.md).
- 2026-12-23 Job picker icons without a background, by the owner ("icon ขอ ไม่มีพื้นหลัง").

- 23 ธ.ค. 2026 ตรวจยืนยัน [บั๊ก 16 กลุ่ม](crew-bug-review.md) ซ้ำที่ 4468387 แล้ว งานแก้เดิม dc1bfcd และ 2994007 ขึ้นจริงตั้งแต่ 0b402829 ชุด crew bug review ใน tests/backend.mjs ผ่านด้วย Chromium และ D1 จำลอง รุ่นที่ตรวจบน Cloudflare f53d0bd6-c15c-44f2-88db-2e8ff697536e รับทราฟฟิก 100% เว็บช่างและ LIFF ตรงกับ HTML ที่ประกอบจากต้นฉบับ รหัสหน้า CS ตรงกัน gmji1se0ei ฐานจริงตรวจแบบอ่านอย่างเดียว ใบเปิดที่ผูกจุดตรวจ 3,900 ใบตรงกับ x ทุกใบ รวมของช่าง 48 จุด 43 ห้อง ไม่มีใบช่างเปิดซ้ำ ข้อความด้านล่างที่บอกว่ายังไม่ได้แก้เป็นรายงานเก่า รอบนี้ตรวจซ้ำเฉพาะชุด 16 กลุ่ม ไม่ได้แก้แอปหรือ deploy ซ้ำ ยังไม่ได้ทดสอบบน LINE ใน iPhone จริง
- 2026-12-23 Owner keeps the line under the room opened last in the one-job list ("เก็บไว้").
- 2026-12-23 CS photo review: photos of the open unit and the next one are fetched ahead and kept on the device, the small copy shows meanwhile (photo-inbox.md, "Opening photos fast").
- 2026-12-23 Profile pictures come from one place in CS, the crew web and LINE (crew-app.md, "One picture per person"). The browser's confirm/alert/prompt boxes are replaced by the app's own (ui-devices.md, "Question boxes"). Asked the owner what to do with leftover walk photos of checked rooms.
- 2026-12-23 CS unit header without the floor chip and the history clock, by the owner; the change log moved to the foot of the unit (ui-devices.md). Owner picked B and asked for the room details at the top; both built. Item boxes and the four counts are now one width on phones too.
- 2026-12-23: live `1c46a222` (faces, question boxes, unit header B with even boxes, two back guards). Next: arrows that answer a drifting finger, the type in the plan button, no Mirror tag and no orange frame, a ring on the room opened last.
- 2026-12-23: live `5606796e` (arrows, type in the plan button, ring on the last room). Owner asked for a small FLOOR word in the middle of the floor strip, smaller standard avatars, and an own menu on the avatar ("จะต้องมีเมนูของตัวเอง ทำ popup ออกมาก็ได้ มีเปลี่ยนชื่อ เปลี่ยน pw"). A/B pictures sent for FLOOR and the avatar menu; extra photos ("รูปเพิ่มเติม") built, pictures sent. Nothing of these is live; waiting for the pick.
- 2026-12-23: live `62bb3c7a`: own menu on the avatar, faces as a badge on the tile, FLOOR word, smaller faces, extra photos (ui-devices.md, photo-inbox.md). Found by a test that failed now and then: photos taken while the page redrew itself were lost; fixed in `profile.txt` for all three apps.
- 2026-12-23: live `90e660f3`: the crew web's menu is a popup under the picture, with change name and change password (owner "ทำในเว็บช่างด้วย"; crew-app.md, Own menu).
- 2026-12-23: live `e735ff0e`: bug hunt on three browser engines, ten fixes in CS, crew web and LINE; a clear ring on the photo in view (owner "ตัวเส้น select ดูยาก"). See ui-audit.md, Browser hunt.
- 2026-12-23: live `2f259b86`: the photo in view is larger and the others dimmed, with motion (owner picked C of three; photo-inbox.md, The photo in view).
- 2026-12-23: live `342cc8d6`: "แนบรูปนี้" and "แนบ N รูป" count on the first press (photo-inbox.md). Mockups sent for installing / team / star on the map (ui-audit.md).
- 2026-12-23: built, not deployed: icons on the room cards, team pill after the floor, gold star, FLOOR word in the crew web, no ทีม button. Three ways to show the team in the floor pickers sent to the owner (ui-audit.md).
- 2026-12-23: live `0e2a160f`: room map with status icons, installing filter, team colours on the floor numbers, solid priority star, no ทีม button and no problem number on the floors; FLOOR and team colours in the crew web (ui-audit.md).
- 2026-12-23: live `91a2e6c9`: the map filter row stays on one line at 1280 and 1366 with live numbers (checked live, Thai and English); 1240 still wraps to two.
- 2026-12-23: live `c9fbb2d8`: the same status icons in the CS room counts and all over the crew web; the CS room's colour legend is gone (ui-audit.md).
- 2026-12-23: live `e0861364`: "เหมือนห้อง X" is offered only while the unit has an item nobody checked (owner, room 108); icons by the counts in its confirm sheet.
- 2026-12-23: live `52b95a1c`: second hunt over every CS and crew screen, all proven bugs fixed; picked photos marked in the desktop strip (ui-audit.md, Second hunt). Asked the owner about "หน้าต่าง" in the living room of Type 1B-AA (open-items.md).
- 2026-12-23: "หน้าต่าง" (`cmxo5db1via0u`) in Type 1B-AA: the owner said to hide it; it was already hidden from the `ae` account at 16:23 that day, so nothing was written. Correction: 156 rooms are 1B-AA, not 15, and four (1023, 1026, 1102, 1149) hold a ยังไม่ติดตั้ง result for it, kept but no longer shown.
- 2026-12-23: live `fc0c712e`: status keys 1 to 4 work with the Thai keyboard layout; key 2 no longer opens the search over the popup.
- 2026-12-23: five helpers compared ways to check a room from walk photos on floor 1's log. Mockups 1 (list leads, photos follow) and 2 (1 plus one confirm per area for repeated ยังไม่ติดตั้ง) sent to the owner; findings in photo-inbox.md.
- 2026-12-23: owner could not tell the room-check mockups apart, so a clickable prototype was made (claude.ai artifact J1cpF3wfTzrSkWXfLCPpis, private to the owner): one made-up room, 15 items, the current way beside 1 and 2, with tap counts. Waiting for the pick. No app code changed.
- 2026-12-23: owner said the clickable prototype still "look no different". Replaced it at the same link by a self-playing side by side (now 8 taps, new 4; then the forgotten window). Only one new way is offered now, design 1. Lesson: show one job, two phones, no choices to press.
- 2026-12-24: crew web ประวัติ: one card per room, a "ทุกห้อง" filter, faces level with the names (they hung about 6 px low). Owner "ประวัติยังไม่มีหมวดห้อง".
- 2026-12-24: CS สรุป: contractors and bottlenecks drawn in the same row as ความคืบหน้า (name, counts, %, stacked green/purple/orange/gold bar, chevron); counts come from `progOf().tr`. Team table bar too. Owner "ทำให้เป็นรูปแบบเดียวกัน แบบใหม่".
- 2026-12-24: ใหม่จากช่าง opens the exact item and note. Owner "เวลากดเข้าไปดูจะต้องเด้งไปจุดๆนั้นเลย". Crew web: a job's history is open at once, its heading still folds it. Owner "ประวัติของช่างให้แสดงเลยไม่ต้องย่อ", "มีปุ่มไว้".
- 2026-12-24: crew web: orange box of open CS fixes removed from the job drawer; the history is drawn as CS cards. English glossary for crew spellings (`CREW_EN`). Owner "เอาด้านบนออกแล้วให้มันแสดงประวัติเอา แบบเดียวกับ cs", "แปลพวกไทย เป็น eng".
- 2026-12-24: crew web room sheet: three equal chips a row, done/all per area, team pill in its colour and the ring in the bar. Owner "จัดเรียงหน้า 3แถวแบบ cs ขาด team สี และ percentage บนบาร์".
- 2026-12-24: crew web room sheet: ติดปัญหา count/filter, six boxes 3×2; floor out of the bar, type in gold. Owner "ติดปัญหายังไม่มีตัวสรุปฟิลเตอร์ / เอาชั้นออก ใส่ type เด่นหน่อย สีตัวหนังสือ", "พื้นที่เหลือ … จากที่โยก % ไป".
- 2026-12-24: crew web room sheet: frameless plan/print buttons, one-line bar, thinner count boxes. Owner "3แถวไม่เอากรอบปุ่ม แล้วแถบมันใหญ่ไปป่าว".
- 2026-12-24: crew web floor card: แปลนชั้น button, counts as bubbles that filter the rooms. CS unit page: ประวัติ (0) shows with "ยังไม่มีบันทึก" when a unit has none (owner thought room 1238's history was gone; it never had a note).
- 2026-12-24: one backend run failed once at "opens a room and saves" (chip still not เสร็จ after 6.5 s) while four browser jobs ran together; 6 repeats under double load passed.
- 2026-12-24: /liff leads to the contractors' web app (owner "แก้ไข lineliff แก้ ให้พาไปยังแอพใหม่"): opens gs-crew /crew outside LINE by itself, with a button and copy link; unsent work is sent first. All 9 LINE members have a web ID.
- 2026-12-24: owner "แก้ desktop ช่าง ยังไม่ชอบ เอาคล้ายๆ cs ได้": mockups next.
- 2026-12-24: room 720: the crew report "กระจกแตก" (LINE) moved from ฟลอร์เดรน to ราว/กระจกระเบียง at the owner's ask, drain back to ยังไม่ตรวจ; audit 34469-34470, migrations/2026-12-24-room720-railing.sql (run once, do not replay).
- 2026-12-24: live 92d50c45. Owner picked B for the crew web on a computer: side menu and toolbar as CS, a room opens in a panel on the right with the map still in view.
- 2026-12-24: live a6e7109e. Crew web on a computer rebuilt as design B (left menu, toolbar with floor stepper, room and job in a non-modal panel beside the map), see crew-app.md. Full suite 4 PASS, crew-fixes PASS; checked at 1024/1280/1440 on test data, not on a contractor's own computer.
- 2026-12-24: live 74e386b2. Owner: the room check design was still unclear, "ขอเสมือนจริงหน่อย ลองดึงมาสักห้อง 2 ห้อง เอาแค่ข้อมูลมาแต่ไม่เอาที่ลงบันทึกไว้". New admin page /try: the real app on units 120 and 115 with blank results and design 1, nothing saved (photo-inbox.md). Full suite 4 PASS; live check on a phone profile: 63 and 53 blank items, photos load, 12 items marked, no write request.

- 2026-12-24 เว็บช่างรุ่น `2c498485`: กล้อง/คลังภาพเป็นไอคอน แผงงานเตี้ยจากล่างบนมือถือ เปลี่ยน "เสร็จ" ได้ทุกคนในทีมรวมที่ CS ลง คำแนะนำตรงกับงานและเรียงใหม่ตามที่พิมพ์ หัวแผงงานเรียงแบบ CS และคนที่มีสองบัญชีชื่อเข้าใช้เดียวกันขึ้นเฉพาะห้องล่าสุด ดู [crew-app](crew-app.md)
- 2026-12-24 รุ่น `b14dd1d1`: ตัวดูรูปเว็บช่างใหม่ตาม CS (เจ้าของ "photo viewer เหมือนยังไม่มีของช่างนะ ลองดูรูปแล้วแปลกๆ") แก้ลำดับย้อนหน้าใน crew.html (`LATER`, `hUp`) และกันกดเพิ่มของเข้าซ้ำใน CS
- 2026-12-24 รุ่น `8734dab9`: ย้ายแบบจาก /try เข้าหน้าตรวจห้องจริง (เจ้าของ "เอาขึ้นหน้าตรวจจริง") ลบ /try · แก้ `flush()` ใน CS: บันทึกที่กดตอนคิวกำลังปิดเคยค้าง 15–60 วินาทีทั้งที่จอบอกว่าบันทึกแล้ว มีเทสต์ใหม่ที่ตกกับโค้ดเก่า · ส่งภาพตัวอย่าง CS แบบช่าง รอเจ้าของเลือก
- 2026-12-24 รุ่น `9aab4247`: หน้าต่างรายการ CS แบบช่าง (เจ้าของ "ตามภาพ ใส่ปัดด้วย และ ข้อต่อไปไม่ต้อง", "ขาดหัวแบบ drawer ด้วย", ปัดแล้วเห็นอันก่อนและอันถัดไป "ช่างด้วยนะ") · ผู้รับเหมา เป็น ช่าง อังกฤษคง Contractor ("เอา contractors ดีกว่า") · เทสต์ฝั่งช่างรอให้แผงหยุดก่อนแตะ
- 2026-12-24 รุ่น `d8b2d04f`: ไล่บัคสองแอป แก้หน้าต่าง CS ค้างเมื่อแตะสองนิ้วระหว่างลาก สีจุดในประวัติช่างตามสถานะของบันทึกนั้น สีผลค้นหาช่าง · รายการให้เจ้าของเลือกอยู่ใน ui-audit.md
- 2026-12-24 รุ่น `04ae25db`: บันทึกทุกอย่างขึ้นจอทันที ส่งเบื้องหลัง (เจ้าของ "การบันทึกทุกอย่างขอให้เร็วที่สุด ไม่ให้ user รอนาน", "ยังไม่พอ ต่ำกว่า .2") · วัดบนเครื่องจำลองที่หน่วง CPU 4 เท่าและเน็ตตอบช้า 1.5 วินาที: CS 0.09–0.21 วินาที เว็บช่าง 0.06–0.17 วินาที (เดิมเว็บช่างรอคำตอบ 1.6 วินาที และ 15 วินาทีเมื่อมี 3 รูป) · เทสต์ใหม่ใน crew-bugs.mjs และ frontend.mjs
- 2026-12-24 รุ่น `41a2c135`: เจ้าของ "ทำทุกข้อ" จากรายการจุดที่สองแอปต่างกัน · คำสถานะชุดเดียวกันสองแอป (เสร็จ แทน ผ่าน, Problem, To fix, Not checked, unit) · ส่งงานใช้คำว่าช่าง · เว็บช่างบนคอมกด 1–4 และ ← → · ข้อ 4 5 7 8 ทำแบบ A/B ส่งให้เลือก
- 2026-12-24 รุ่น `2be7234b`: ลิ้นชัก CS ทุกหน้ามีหัวแบบเดียวกัน (เจ้าของ "drawer ยังไม่ครบนะของ cs")
- 2026-12-24 รุ่น `d0c01078`: ห้องเปิดเต็มเป็นลิ้นชักทั้งมือถือและคอม · ‹ › และการปัดเห็นสองหน้าพร้อมกัน ความสูงคงที่ · ดูรูปแบบเดียวกันสองแอป · รูปของห้องย้ายเป็นไอคอนในกล่องบันทึก · เจ้าของเลือก "4a 5B 7a 8b ใส่สี ทีมด้วย" · บัคที่เจอระหว่างทดสอบ: CS ถาม "ยังไม่ได้บันทึก" ผิดตอนหน้ากำลังเลื่อน และเว็บช่างปิดห้องที่เพิ่งเปิดถ้าเปิดตอนแผ่นเก่ากำลังปิด แก้และมีเทสต์แล้ว
- 2026-12-24 รุ่น `852ec323` และ `58d6d457`: จากวิดีโอสองคลิปของเจ้าของ ("จุดที่ต้องแก้เรื่องสี กระพริบ การเด้ง", "หน้า checklist มันหาย") และ "ไปย้อนดู ทุกๆการให้แก้ จะต้องแก้จาก root cause แล้วไล่แก้ด้วย" · CS: แผ่นไม่เล่นท่าเปิดซ้ำหลังปล่อยนิ้ว หน้าข้างๆ สีและ ✕ ตรงกับหน้าจริง เปิดหัวข้อจากเมนูโดยแผ่นไม่หาย ปุ่มกลับของเครื่องย้อนทีละหน้า · ช่าง: ห้องค้างอยู่หลังรายการ หน้าพิมพ์ และค้นหา บนคอมแผงขวาไม่หายตอนเปิดพิมพ์ · ไล่ด้วยการถ่ายจอทุกเฟรม 48 ขั้นใน CS และ 27 ขั้นในเว็บช่าง
- 2026-12-24 รุ่น `363827c8`: เจ้าของ "ดูเรื่องโหลดหน้าแรกแอพช่วง ช้าเกิน", "ของช่างยังไม่มีรูปแบบที่เข้าเช็คล่าสุดกรอบ", "แก้ของ cs เวลาปัดแล้วui กระตุก", "เจอละมันกระตุกตรง scrolling bar", "ช่างไม่มีเบลอหรอ", "keyboard ฝั่ง cs เปิดไม่สุดแบบช่าง แก้from root cause" และ "ไล่ดูจุดอื่นด้วย" · รายละเอียดอยู่ใน [ui-devices](ui-devices.md) และ [crew-app](crew-app.md) · บัคที่เจอระหว่างทดสอบ: กรอบ NEW โผล่หลังห้องเลื่อนเข้ามา มุมแผ่นเห็นหน้าหลังคมหลังปัด รูปที่ส่งค้างเพราะเน็ตอ่อนรอถึง 60 วินาทีกว่าจะลองใหม่
- 2026-12-25 รุ่น `335668e0`: เจ้าของ "ไล่ดูจุดอื่นต่อด้วย ทั้ง cs และช่าง หลังจากนี้ install taste skill" และ "เพิ่ม search" (ภาพหน้าเลือกงานของเว็บช่าง) · เพิ่มช่องค้นหา 3 จุด แก้ค้นหาคนที่ไม่ซ่อนแถว ช่องค้นหาบนคอมที่ขยับเวลาเปลี่ยนหน้า แผ่นคัดรูปที่โตหลังโหลด และปุ่มเล็กบนมือถือ รายละเอียดใน [ui-devices](ui-devices.md) · taste skill 2.6.0 ชุดเล็ก ดู [ship](ship.md)
- 2026-12-25 · Mockup only: CS summary page redrawn with the design-taste-frontend skill (floor chart, one table for trades and jobs). No app code changed; waiting for the owner's decision.
- 2026-12-25 รุ่น `03fabb23`: เจ้าของ "เวลาเลื่อนๆปัดๆมันกินทรัพยากรมากไหม", "มันกระตุกไม่ลื่นๆ" และ "รูปจากช่างไม่ต้องเอาใส่ลงมาให้คัดนะ" · ปัดหน้าต่างใช้กราฟิกเหลือราว 1 ใน 3 ทั้งสองแอป · รูปช่างไม่เข้าช่องเลือกรูปและไม่เข้ากล่องคัดรูป
- 2026-12-25: เจ้าของถาม "ของยังไม่มา วัสดุไม่พอ รอทีมอื่น นี่คือมาจากไหน" · เป็นคำช่วยกดที่ Claude ใส่ไว้ (`REASONS`/`WAITS` ใน crew.html, `WAITS` ใน index.html) ไม่ใช่บันทึกจริง รอเจ้าของบอกว่าจะเอาออกไหม · "งานแก้ไข ยังเป็นรูปแบบเดิมอยู่ต้องปรับ" กำลังทำแบบหน้างานค้างคู่กับหน้ารายการ
- 2026-12-25 รุ่น `af714c24`: เจ้าของ "เอาหน้าสรุปใหม่", "เปลี่ยนเช็คลิสต์ไม่ได้ ออกไม่ได้", "ไม่รู้ค้างหน้าไหนขึ้นทุกอันเลย ด่วน", "หน้าสรุป คอนเทนเนอร์ ใส่ข้อมูลด้วยไม่ใช่หายเลย", "ตรงคัดรูปหน้าตาแปลกๆ", "แก้ไขตรงคำแนะนำ กดแล้วไม่ตรง" · สาเหตุและกติกาอยู่ใน [photo-inbox](photo-inbox.md) และ [ui-devices](ui-devices.md)
- 2026-12-25: ส่งภาพแบบหน้ารายการและหน้างานค้าง (มือถือและคอม ตอนนี้เทียบแบบใหม่) ให้เจ้าของแล้ว ยังไม่แตะโค้ดจริง · ข้อเสนอของ Claude: หน้ารายการบนมือถือใช้แบบใหม่ บนคอมคงตารางเดิมที่เห็นเลขครบทุกห้องไว้ แล้วเพิ่มยอดรวมกับช่องนับ · หน้างานค้างใช้แบบใหม่ทั้งคู่
- 2026-12-25 รุ่น `c9b68f51`: เจ้าของ "ส่วนที่ติ๊กเอาตามนั้น" (หน้างานค้างใหม่), "กดอะไรก็แล้วแต่มันรีเซ็ตตำแหน่ง", "แก้ไขพวก drop down ไม่เข้ากับเวป … ไล่ดูทั้งหมด", "การเลื่อนรูป … เอาแบบ google photo", "เลือกรูปแนบแล้ว อันต่อไปมีติ๊กค้าง", "พวกคำแนะนำ … มันต้องทับไป แต่ถ้าเป็นคำใหม่ ก็เพิ่มไป" · รายละเอียดใน [ui-devices](ui-devices.md) และ [traps](traps.md)
- 2026-12-25: หน้ารายการ เจ้าของ "เอารูปแบบตารางให้เหมือนเดิมจะดูง่ายกว่า … ไม่อยากได้ขีดๆแบบนี้" · ทำแบบใหม่ที่คงตารางเดิมไว้ ให้เลือก A หรือ B ก่อนทำจริง
- 2026-12-25 รุ่น `27b60dfa`: เจ้าของถาม "And if we used copy from otther room its cant add photo and comment on the same status ?" · ทดลองแล้วปุ่มบันทึกเก็บได้ แต่แตะสถานะเดิมซ้ำไม่บันทึก แก้ให้บันทึกทั้งสองแอป · พบเพิ่ม: เน็ตช้าแล้วเปิดแอปใหม่ก่อนส่งครบ ประวัติดูเหมือนหายจนส่งหมด แก้ที่ `loop()`
- 2026-12-25 รุ่น `27b60dfa` (ต่อ): เจ้าของ "เวลาคัดรูป ขยายให้เต็มได้เลย ไม่ต้องมีช่องว่าง", "ได้ทุกหน้าจอนะ" รูปเต็มช่องทุกขนาดจอ · "ใส่ icon ให้ด้วย" ในรายการเลือกทุกตัว · "ใช้เมาส์เลื่อนไม่ได้" แถวเลื่อนใช้ล้อและลากได้ทั้งสองแอป · "หน้าแก้ไขยังเป็นรูปแบบเก่า" เปลี่ยนเป็นการ์ดเดียวกับหน้าข้อ รวมโน้ตทั้งห้องและขั้นตอน CS · "เวลาเลือกแล้วไม่ต้องปรับตำแหน่ง" แถบรูปอยู่ที่เดิม รูปที่ใช้แล้วยังอยู่
- 2026-12-25 รอบประสิทธิภาพ (จำลองเครื่องช้า 4 เท่า ข้อมูล 2,500 ห้อง 12,300 บันทึก): สรุป 0.86 → 0.40 วิ, รายการ 0.93 → 0.61 วิ, งานค้าง 0.68 → 0.48 วิ ตารางและตัวเลขเหมือนโค้ดเดิมทุกตัวอักษร (`same.mjs` เทียบ HTML) สาเหตุ: นับทุกห้องใหม่ทุกครั้ง, จัดหน้าตารางเก่าก่อนวาดใหม่, สร้างดัชนีบันทึกใหม่ทั้งตึกทุกครั้งที่บันทึก
- 2026-12-25 ลงผลจากรูป: เจ้าของ "จากข้อมูลที่มี เราดูในรูป แล้วลงข้อมูลให้หน่อย … ลองไปเทรนจากที่เคยลงๆไว้" · เรียนจาก 112 114 119 แล้วทายห้อง 104 106 108 ก่อนเปิดคำตอบ: ตรง 148/156 (94.9%) เทียบกับเดาตามห้องอื่นโดยไม่ดูรูป 146/156 (93.6%) · บอก "เสร็จ" ผิด 4 จุด เทียบกับ 8 จุด · พลาดซ้ำที่ผนัง กระเบื้องห้องนอน และระเบียง จึงเว้นจุดพวกนี้เมื่อรูปไม่ชัด · พบห้อง 124 ประตูเมนลงว่าเสร็จแต่ในรูปยังไม่ติดตั้ง และ 121 กระจกระเบียงแตกร้าว · ยังไม่ได้เขียนข้อมูลจริง รอเจ้าของยืนยัน
- 2026-12-25 หน้ารายการ: ส่งแบบ A (ตารางเดิม เลขห้องซ้ำทุกหมวด) กับ B (เลขห้องในทุกช่อง) แถวจำนวน 4 สถานะด้านบนกดเพื่อเน้น · รอเจ้าของเลือก
- 2026-12-25 AI ลงผลจากรูป: เจ้าของเลือก Opus 5.6 และเน้นความไว ส่งแบบ A/B (มือถือ เดสก์ท็อป สว่าง มืด) แล้ว คิด % จากการทายย้อนหลัง 242 ห้อง ยังไม่มีโค้ดหรือข้อมูลจริงเปลี่ยน รอเลือกแบบ
- 2026-12-25 AI ลงผลจากรูป แบบ A ("A สิ"): `functions/api/airead.js`, `aiSheet` ใน index.html, ปุ่มในหน้าห้องและคัดรูป อ่านอัตโนมัติหลังจัดรูปเข้าห้อง คำตอบอยู่ col `airead` ลงผลเมื่อคนกดยืนยันเท่านั้น · เพิ่ม `@anthropic-ai/sdk` · ยังไม่มีคีย์ในระบบจริง ปุ่มจึงซ่อน ยังไม่ได้วัดเวลาและค่าใช้จ่ายจริง · ขึ้นจริงรุ่น 2ed5f2ee
- 2026-12-25 อ่านรูปแทน API: เจ้าของ "อ่านให้เลยได้ไหม จากนี้ ลงข้อมูลเลยไม่ต้องใช้ api" · อ่าน 121–124 ลง col `airead` 186 ข้อ รอคนยืนยัน ผลจริงใน `r2` ยังไม่เปลี่ยน ตรวจบนเว็บจริงมือถือและคอมแล้ว
- 2026-12-25 ลงผลจริง 121–124: เจ้าของ "ลงผลจริง 159 ข้อเลย" ลงแล้ว 155 ข้อในชื่อบัญชีเจ้าของ (4 ข้อหน้าต่างห้องนอนถูกซ่อนระหว่างนั้น) · "เอาที่มั่นใจลงไว้ … ที่ไม่มั่นใจ ก็ใส่ % ไว้ก่อน ให้คนตรวจ ไม่ใช่ใส่เองหมด" เป็นกติกาถาวร
- 2026-12-25 รุ่น `ec2fb14f`: เจ้าของ "รูปไม่แสดง แก้ไขรูปเพิ่มรูปจาก gallery ยังไง" สาเหตุ: หน้า AI อ่านรูปจำเลขรูปชั่วคราวที่ย้ายไปแล้ว ช่องที่ไม่มีรูปกดไม่ได้ และแถวที่เปิดไม่มีที่เลือกรูป · แก้: เลือก เอาออก ถ่าย หรือเพิ่มจากคลังภาพในแถวได้ แถวที่ตรวจแล้วแสดงรูปจากบันทึกจริง ทุกแถวมี % · "หาวิธีเก็บข้อมูลที่เทรนไว้" เก็บเป็น [photo-reading](photo-reading.md), `scripts/photo-read/` พร้อมคำสั่ง `learn` ที่เทียบกับผลที่คนแก้
- 2026-12-25 รุ่น `91c1f75b`: เจ้าของ "คลังที่ว่าคือคลังจากที่ถ่ายๆมาอยู่แล้วนะ เผื่อว่า ai ดึงมาไม่หมด" · ปุ่ม "รูปที่ถ่ายไว้" ในแถว AI เปิดคลังรูปของห้อง รวมรูปเพิ่มเติมด้วย
- 2026-12-25 เจ้าของ "ดู 1119 ให้หน่อย เหมือน type นี้มีรายการหาย": `settings/typeitems` hide 1B-A มี `cbd2` ตั้งแต่ 14:00:54 (เมนู "ไม่มีในแบบ 1B-A" ซ่อนทั้งไทป์) เจ้าของเปิดคืนจากหน้า Type 15:12:48 ไม่มีผลตรวจหาย ไม่ได้แก้ข้อมูลจากฝั่ง Claude
- 2026-12-25 · audit round 1 (live `bab10a51`): the "who is working" query read ~36,000 rows per call (95% of D1 reads); it starts from `docs_at` now, ~2,900 rows · `functions/api/crew.js`
- 2026-12-25 · audit round 2, saving: a crew save that stopped halfway finishes when resent (the room keeps its `cid`), D1 "overloaded" is retried, network calls have time limits, one refused photo no longer blocks the other saves in CS, a refusal stays on screen 30 s; index `docs_issue_k` for a room's notes · `crew.js`, `crew.html`, `index.html`, `schema.sql`
- 2026-12-25 · audit round 2, screens: every screen of both apps crawled on phone and desktop, light and dark, Thai and English. Fixed: unpicked units in Print were nearly invisible, "Copy text" stayed English, the job sheet's name differed from its menu entry, emoji on buttons became line icons, text under 4.5:1 contrast, one round ✕ in every crew drawer, the search box spilled into its neighbour beside an open unit
- 2026-12-25 · dead code out of CS (old inline editor, old unit page kept for hidden phones, unused CSS): about 17 KB. `tests/crew-fixes.mjs` runs inside `npm test` as a part; combine, split and hide units have a test for the first time
- 2026-12-25 · round 2 live as `d233777f` (Git `bfa9442`), full suite 4 PASS; live A/B on a phone at 4x CPU: งานค้าง median 532 ms against 585 before, สรุป 502 against 804

- 2026-12-25 · by-item page design B live as `43cc88c8`
- 2026-12-25 · UX pass on phone, PC and iPad (both ways up), both apps: popups close with a movement at every width and the veil fades with them; by-item cells on a tablet 34x32 px (were 15 px wide); one scroll and an always-reachable button in the print picker; at 1024 px the room's CS step and the page buttons no longer cut off; "ยังไม่ติดตั้ง" on one line in the crew's pick-units cards. Live as `a702bc6d`
- 2026-12-25 · crew web: a name or picture changed while an answer was on its way jumped back to the old one for a moment; the change now counts as a save (`SENT++`), so that answer is asked for again
- 2026-12-25 · another sweep of both apps ("ไล่ดูจุดอื่นต่อด้วย ทั้ง cs และช่าง"): random-tap runs on phone, tablet and PC, also with the network going away and coming back (nothing lost, same picture after a reload). Found and fixed: with a unit open on a PC or a tablet on its side, going to สรุป or แปลน left an empty strip on the right (`setView` cleared the open unit only for รายการ; now for every page but the map and งานค้าง); job names over the numbers in the summary at 360 px; a scroll inside a scroll in the units page; the "no plan picture" box was dark text on black; the crew's pick-units bar takes one row on a wide screen · live as `c194ff55`
- 2026-12-25 · hiding an item says how many units lose it and how many already have a result, before the second tap (owner "บอกด้วยจะดี"): "ไม่มีในแบบ", "เอาออกทุกห้อง" and the bin in the categories page (`hideN`)
- 2026-12-25 · crew web: after changing one's own name, picture or ID the copy on the phone is written at once (`mine()`); before, the next opening showed the old name until the server answered. Found by a full test run, test made to fail on the old code
- 2026-12-26 · crew web: jobs with the same name in several areas (ประตู ฝ้า แสงสว่าง …) are one job with a row per place (owner picked B as a table; "กล้องอย่าหายนะ"). A new test found that a photo added after switching place and back became a separate note; `CUR` is now kept per place
- 2026-12-28 · live data, on the owner's order ("แก้ 16 ห้องเลย"): floor-8 door results split into bathroom and bedroom as the contractor had written, 16 units, with audit rows. 829 833 842 and 808 left for people
- 2026-12-29 · how we work (owner: A for all six): release scripts with a lock and a guard hook, `CLAUDE.md` rewritten short with reasons, short summaries, a new chat per job; `crew-app.md` split into [crew-app](crew-app.md), [crew-line](crew-line.md), [archive-crew](archive-crew.md); unused `wiki-keeper` agent removed · [ship](ship.md)
- 2026-12-29 · crew web: new data arriving in the 0.24 s while the room drawer goes down drew the room again and brought the drawer back up. `redraw`, `qShow`, `jobSaved` and the people pages leave a closing or closed sheet alone. Likely the backend test that failed twice at the Android-back steps (line 373); the new check fails on the old code. CS hides its sheet at once and does not have this
- 2026-12-29 · frontend test "after copying a unit…": it reloaded the page in the same moment as ten saves, before the phone had written them (seen once in a full run, 1 of 12 when repeated under load). The test now waits for the write; the app is unchanged
- 2026-12-29 · both apps, version 1829ca52: an answer that comes after the person has moved on no longer closes or replaces the page now open (CS settings, rooms, categories, types, linked items, documents; crew people pages, password, ID, printing). CS also: a note or an edited defect left before it was saved lost its photo or its words (the fields were read after a wait); a second tap on a slow network added a checklist item twice; a failed save says so though its form is gone. New checks fail on the old code · [traps](traps.md)
- 2026-12-29 · tests: one full run lost a lane because its port was taken by another lane's server; `freePort` now picks 20000-31999, below the range the system hands out
- 2026-12-31 · owner: "lean this and make it more premium" (react-bits, magicui, motion). Clickable mock-up of A (soft depth) and B (A plus ink and gold heads) made for a pick; nothing in the apps yet. The libraries are for React, so only the ideas are used: gliding choice, status filling from the finger, rolling numbers, one light round a finished room. No live backgrounds (cost) · `prototypes/premium/`
- 2026-12-31 · owner picked A: soft depth, moving marks, rolling counts and one light round a finished unit are live in CS and the crew web, version 07db9188 ([ui-devices](ui-devices.md)). Fixed on the way: the "saved" word covered the pick button in the photo viewer. 4 PASS on the fourth full run (the first three: the toast, two test expectations and the new check's own setup)
- 2026-12-31 · owner: "ไล่ดูจุดอื่นต่อด้วย ทั้ง cs และช่าง": the sub-screens of both apps looked at with look A (phone, desktop, some at tablet width, light or dark). Fixed: a picked ยังไม่ตรวจ unit had no ring, the crew's several-units bar covered the menu bar, a saved ติดปัญหา was headed ต้องแก้ไข, old outlined tab bars, plans unmarked in the CS side bar, shadows on flat rows, icons and gaps. Live as becc2118, 4 PASS on the second full run (the first: the new check measured too early)
- 2026-12-31 · owner: "ไล่ดูหน้าคัดรูปต่อด้วย ตอนมีรูปค้าง": every step looked at with made-up photos waiting (groups, sorter, unit, gallery, AI answers). Fixed: warnings lay under the drawer and were never seen (`warn()`), group controls on one line, icons for emoji, one gold button. Live as b5e16afe, 4 PASS
- 2027-01-01 · owner: CS has no progress print like the crew web's, and its papers are too plain: progress report with live preview, warm heads on the other papers; long prints 100 s → 1.3 s (144 pages, live data); two bands on a tablet are cards. All other screens in English on tablet sizes: clean. Live as bf675bd7, 4 PASS. Found: 6 items marked ต้องแก้ without a note (102, 624, 626, 1029, 1033S, 1108) count in the badge but not on the งานค้าง list; told the owner, not changed
