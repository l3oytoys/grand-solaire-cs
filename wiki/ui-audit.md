# UI/UX audit, 2026-12-22 (CS + crew web)

Owner: "วิเคราะห์ UI UX design project นี้ มีอะไรจะต้องแก้ไข ลองตรวจงานดูด้วย" and "สำหรับหน้าเดิม cs อาจจะต้องแก้ หน้า แผนผังใหม่ ให้ใช้งานง่ายกว่านี้".
Method: test data, Chromium, phone 390 light/dark and desktop light; contrast, text size, tap size, clipping measured on 9 CS screens and 14 crew screens. Not covered: login, photo sorting, LINE LIFF, real phones. Owner picked map A ("เอาแผนผังแบบ A"). Items 1–4 and the history links/✕ of item 5 are fixed; still open: crew desktop width (5) and all of item 6.

1. CS รายการ (desktop overlap confirmed live): on desktop the คัดรูป button covers the สรุป tab (a click there opens photo sorting); on phones the item picker overlaps the floor picker.
2. CS floor map: phone cells are 12 px high, no room numbers, up to five marks per cell. Mockups A (floor strip/list + room cards) and B (floor rows that open) sent; waiting for the pick.
3. CS phone header, accounts with a long name only (short names are fine live): the avatar shrinks to 4 px and the CS badge is cut.
4. Contrast below 4.5:1: crew "เหลือ N" yellow on white 2.1, crew "แก้ N" 3.74, crew not-installed text 2.9; CS dark "ต้องแก้ไข" white on orange 2.32; CS grey on beige 4.14.
5. Crew web: history room links are 21 px high, team ✕ is 30 px; desktop uses only the middle column.
6. CS has emoji buttons with no words in the room header, and 9-11 px text on the dashboard.

## CS map A: old functions against the new map
| old map | new map |
|---|---|
| all floors at once, % per floor | floor list (phone strip `.mf`; on a PC the panel `#tbP`, see [ui-devices](ui-devices.md) layout B) with %; units of one floor (`MF`, kept in `gsMapFl`) |
| cell fill, red ring, yellow corner, "!" | card with number, bar and words: ! ปัญหา / แก้ / รอติด / รอตรวจ / ครบแล้ว (at most two lines; the tooltip has all) |
| priority dot, NEW badge, new-from-contractors bar | dot after the number, N on the card, red dot on the floor, first chip (`#crewBar`) |
| combined rooms (`.pair`, `.wide`), bedroom width | outline kept; width replaced by the type on desktop cards |
| team / stage / to-do colours and legend | same four buttons (below the units on phones), tint; stage mode adds the stage name. No POY/MOTI pill on cards or งานค้าง rows (owner: "ไม่ต้องแสดง poy moti ทุกห้อง … มันจะรก"); the legend and tooltip name the team |
| dim units that do not match | only matching units and floors stay; floors show the count; a typed number prefers floors where it starts |
| floor plan on the floor name, dashboard bar → floor, search opens a unit | แปลนชั้น button; bar opens that floor; the number is cleared on the way back |

## Crew web consistency pass (2026-12-22, owner "จุดไหนที่ไม่ค่อย consistance มัน UX ไม่ดี")
Fixed: one wording for history in all three places (`whatOf`); the edit form says เสร็จ / ติดปัญหา like the buttons (was แจ้งเสร็จ / แจ้งปัญหา); สรุป says ต้องแก้ไข (was งานแก้ค้าง); picking rooms had two cancel buttons.

Open, needs the owner's pick (layout or meaning):
1. The same four statuses look different in three places: job sheet, the ⋯ menu of one job over the floor, and the bar for several rooms. Mockups A/B cover the job sheet; the pick should be used in all three.
2. เสร็จ saves at once in the job sheet, waits 5 s with ย้อน on the one-job floor, and asks first for several rooms; undo in the job sheet asks too.
3. ติดปัญหา and ยังไม่ติดตั้ง share yellow; CS shows ติดปัญหา in orange.
4. The room's four filter buttons count CS statuses, so a point shown as กำลังติดตั้ง is counted under ยังไม่ติดตั้ง / ยังไม่ตรวจ there; สรุป and the floor count it apart. Tiles say "กำลังทำ".
5. Next room is a filled button, next job is plain.
6. The menu still offers กลับหน้าเดิม, the old screens with the old words.

## Look-through of every screen, 2026-12-22 (owner "ไล่หาจุดที่ควรแก้ ปรับแต่งจัดเรียง ให้สวยงาม เหมาะสม ใช้งานง่าย ดูสะอาดตา")
Phone and desktop, light and dark, from screenshots. Fixed, nothing removed:
- CS: the four counts on phones use short labels and no longer run into each other; room header, inbox and deliveries use the line icons (were emoji); the dashboard ring was a filled disc (it inherited the room ring's background) and its legend is a 2×2 grid; room status counts stack number over label on phones as on the crew web; ยังไม่ติดตั้ง and badge text are darker; at 360px the search and its buttons stay on one row (`#fQ` basis 250px was overriding the phone rule); the inbox button is hidden on รายการ on phones only (it took a row alone; it is in the menu).
- Crew: legend and สรุป tiles follow the order of the bar; job list is left aligned; room tools fit one row; ห้องถัดไป is centred in the first room.
Crew web on a computer: rebuilt 2026-12-24 as design B, see [crew-app](crew-app.md).

## CS summary (2026-12-22)
Owner: "แก้หน้าสรุปของ cs ด้วย ให้ใช้รูปแบบเดียวกันกับ ช่าง ตรงความคืบหน้า". `progOf(team)` counts rooms per job and floor with the crew web's rule (a room is done for a
job when every place passed); the page, print and Excel use it, and `tests/crew-fixes.mjs` checks both apps give the same counts. The map's floor header still counts items, so its % can differ a little.

## Browser hunt (owner 23 December 2026 "ไล่หาบัคอีก หลายๆจุุด หลายๆที่ หลายๆ platform")
Every screen of CS, the crew web and LINE opened in Chromium, Firefox and WebKit at phone, tablet and PC sizes, both languages and themes, then clicked through. Not done: a real iPhone.
- A tap was lost when data from elsewhere redrew the page while the finger was down (all three apps), and an open picker list closed. Background redraws now wait: `gsBusy()` / `gsIdle()` in `profile.txt`; a person's own change draws at once (`emit(cols,bg)` in CS). The CS picture button `#who` was also rebuilt on every sync; now only when its content changes.
- iPhone below iOS 17.5 and Chrome below 123 do not know `light-dark()`, so CS lost its colours. `public/oldcss.txt` rewrites the page's styles there (CS, crew web, LINE, login).
- CS รายการ scrolled sideways on iPhone (`select{contain:paint}`); LINE ต้องแก้ scrolled sideways when a note held a long link (`.tx`, `.row>div`).
- CS photo arrows used `checkVisibility()`, unknown below iOS 17.4.
- A tap that closed the CS item picker or the LINE menu also pressed what was under it (`gsEat()`).
- The number on คัดรูป had no badge style. Crew web at 1000-1250px: the team name ran under the tabs; Firefox clipped "Summary".
- The photo on screen had a thin grey line (owner "ตัวเส้น select ดูยาก"): it now has the same ring as the chosen status. Purple with a number still means picked.
- LINE ต้องแก้: the room row was 23px high, now 45px.

How to run it again: `apt-get install webkit2gtk-driver xvfb` gives WebKit with WebDriver, conda-forge gives Firefox and geckodriver. Both need HTTPS (`__Host-` cookies), so put a small HTTPS proxy before the local worker and rewrite the origin. WebKitGTK is close to Safari, not the same.

## Map: installing, team, star (owner 23 December 2026, live `0e2a160f`)
- Room cards: the open work is a row of icon + number under the bar: triangle = crew problem, wrench = to fix, drill = installing, box with an hourglass in its corner = not installed (picked 3 of ten), clipboard = not checked ("ทำอันอื่นๆ ด้วยสิ / icon / เอาไว้ข้างล่าง"). The filter buttons carry the same icons with words, so they are the legend. Look: line + soft tint (owner picked set B of four, with the clipboard for "not checked"); symbols `i-stuck i-tofix i-drill i-box i-unck` (Phosphor duotone, MIT; the drill is Lucide with a tint). Keep `stroke="none"` on the Phosphor ones, `.ic` strokes everything. The drill stays faint: "ไม่ต้องเด่นเพียงแค่รู้ เฉยๆ … filter ได้".
- Counts: `crewN(u)` gives `pb`, `go`, and `gw`/`gx` (points being installed that CS holds as not installed / to fix); they are taken out of "not installed" on the card and in the bar, so a point is counted once. Filter `go` in `#fShow` and `[data-mshow=go]`.
- Team: the pill of the crew web (`.tp` now looks like `.pill.side`) stands right after "ชั้น N" in both apps ("moti poy ต้องเหมือนกัน เอาแบบช่าง แต่ว่าเอาวางไว้หลังชั้น"). Each floor has one team or none (60-65 none). The ทีม button of the view switch is gone; a saved `gsMode=team` falls back to progress; the team filter stays under ตัวกรอง.
- Floor pickers: the floor's number is in its team's colour, softened (owner picked 1 of: coloured number, small P / M, team name under it; dots and lines were refused). `data-side` on each floor button (CS `flSide`, crew `sideAt`) sets `--sc`.
- The brown number on the floors (rooms with a crew problem) is gone from the picker and the phone strip: the owner asked twice what it meant, then "เอาออก". It stays in the tooltip and label; the ติดปัญหา filter finds the rooms.
- Priority rooms: a solid gold star in place of the violet dot ("เอาดาวเต็มไม่โปร่ง").
- FLOOR stands above the crew web's floor strip and its desktop floor list (`::before`).
- The page title is now English in English mode from the first load (`#vt` had no `data-en`).

## Status icons everywhere (owner 23 December 2026, live `c9fbb2d8`)
- "ต้องเปลี่่ยนเป็น icon ไหม" (the four counts in a CS room) and "ทำของช่างให้ด้วย เหมือนๆกัน": one icon per status in both apps: clipboard not checked, box + hourglass not installed, drill installing, wrench to fix, triangle stuck, tick done.
- CS room: icons in `.cnt`; the colour legend at the foot of the room is gone (every item box already says its status).
- Crew web: `stIc(k)` with `SIC`, symbols copied into `crew.html` from `index.html` (change both together). Used in the floor head, room tiles, summary, filter buttons, one-job list, PC board, status buttons and the many-rooms bar.
- Crew room tiles count per status now ("เหลือ N" used to add installing and not checked together). A stuck job shows the triangle and still counts as not installed, as on the CS map.

## Second hunt (owner 23 December 2026 "ไล่ดูแต่ละส่วนของหน้า … ไล่หาบัค", "เจอบัคแล้วแก้ให้หมด แล้วขึ้นระบบจริงเลย", live `52b95a1c`)

Every screen of CS and the crew web, on phone and computer. Fixed:

- **CS saving**: a save the server refuses for a moment (500, 503, 429) stays in the queue and goes up later; a save refused for good says so and shows the server's version.
- **CS typing**: a popup with something typed, picked or attached asks before it closes, from the side menu too. A status tap keeps photos, due date and contractor already filled in. An open item follows a colleague's change.
- **CS photos**: the strip under the big photo marks picked photos with the same frame and number as the strip on the right (owner's screenshot). Deleting a walk photo and leaving with unused ones asks in the app's own dialog.
- **CS lists**: ‹ › follow the filter; one search box keeps focus; back from a room returns to the list or summary it came from; ของเข้า can be opened on a computer; the offline badge no longer covers the name.
- **Crew**: a point with an open ticket is ต้องแก้ไข on the floor, in สรุป, in ส่งงาน and on paper (`sOf`), whatever its status says. An edit left unsaved is kept (`EDR`). Changing team without signal keeps the team on screen. Two admins cannot overwrite each other (`rev`/`at`, 409). Search takes several words ("1402 โถ") and counts everything. The room report shows the newest entry, ติดปัญหา and กำลังติดตั้ง.

Not covered: real phones, Safari on a real iPhone, printers. The CS toolbar still wraps to two rows near 1240 px.

## CS and the crew web side by side (2026-12-24)

Fixed: a second finger during a pull left the CS item popup half moved with its motion off; crew history dots follow the status of each note (`noteCls`: a closed fix green, ติดปัญหา dark orange, plain CS words grey), before that every CS note was red; the crew's search drawer showed every count in red because its tile rules only applied inside `.v2`.

Owner 2026-12-24 "ทำทุกข้อ". Built (words and keys):
- **One set of words in both apps.** Thai: ยังไม่ตรวจ, ยังไม่ติดตั้ง, กำลังติดตั้ง, ติดปัญหา, ต้องแก้ไข, เสร็จ, and เสร็จครบ for a whole room. English: Not checked, Not installed, Installing, Problem, To fix, Done, All done; a condo ห้อง is always "unit". "ตรวจผ่าน / Passed" stays only where CS has inspected a repair, and "ผ่าน / ไม่ผ่าน" only on the customer's inspection record. "Room Ready" stays as the name of that figure.
- ส่งงาน in the crew web says ช่าง.
- Crew web on a computer: 1-4 set the status in the order shown, ← → go to the job or room beside it (panel, and the board's panel); not while typing.

Looks, picked by the owner 2026-12-24 ("4a 5B 7a 8b ใส่สี ทีมด้วย และใส่ทีมแบบเดียวให้ช่าง") and built in both apps:
- 4A finished room tile is tinted green.
- 5B ‹ › in the head, no bar at the bottom. The room opens full height in both, the crew head shows the number without "ห้อง", and the crew room follows the CS order (tiles, counts, items).
- 7A crew history filters are one row that scrolls sideways on a phone.
- 8B rooms in search are rows with bar, percent and the coloured team pill; the crew web has the same pill.
