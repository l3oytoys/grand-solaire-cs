# Photo inbox: shoot a whole floor, sort by room, then check each room

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

## The owner's workflow (2026-12-15, their words summarised)
Walking and recording item by item is too slow. Instead the inspector photographs a whole floor in one walk:
for each room, first the **entrance door with its unit number**, then everything from the door to the balcony.
All photos go up as one batch. The AI only **cuts the batch into rooms** at the door photos. Each room's photos
are then checked like a site walk: which items need fixing, which are not installed, which pass.
One photo can show several jobs, and a room needs statuses for many items, not only the ones in photos.

## Storage: R2 staging, Telegram once
- `uploadOneToInbox` shrinks the photo (1280 px) and keeps it on the phone (`keepPh(..., stage=true)`), then the
  outbox uploads it with `/api/upload?stage=1`: R2 object `p…` with customMetadata `stage=1`. **No Telegram post.**
- When a record uses a photo, `promoteIb(rows, cap)` calls `POST /api/promote {id, cap}`
  (`functions/api/upload.js` `onPromote`): sends it to Telegram once with the record's caption, deletes the R2 copy
  and its thumb, stores `pm/<id>` → Telegram id so a retry returns the same id. The inbox doc's `ph` becomes the `t_` id.
  Without a Telegram group the photo stays in R2 and loses the stage mark.
- A photo thrown away (`ibDiscard`) calls `DELETE /api/stage/<id>`; only objects marked `stage=1` are removed.
- Every other photo upload sends `&lid=<phone id>`: the server stores `up/<lid>` → id, so a phone that timed out
  and retried gets the first result instead of a second Telegram post (Telegram 429 waits made this happen before).
- The owner said NO to moving all photos to R2 (cost). Staging is small and temporary, so it fits the free tier.

## Intake (`streamBulkDrop`, state `BULK`)
- One queue. Photos picked while a batch is still being taken in join it (`BULK.q`).
- Progress shows in the hub (`#ibProg`, `bulkHTML()`) and the upload badge; closing a sheet does not stop it.
- Each photo starts uploading right after it is shrunk (`flush()` per photo; `flush1` re-reads IndexedDB keys
  before it stops). Up to 3 upload at once: staged photos in parallel, Telegram ones one by one; a `flush()` while
  one runs calls `UPBG.poke` so new photos join (owner 2026-12-19 "อัพรูปช้า"). A photo that cannot be shrunk and is over 1.5 MB fails instead of storing the full file.
- `beforeunload` warns while a batch is being taken in.

## Waiting groups and the sorter, look (2026-12-31)
- Marks are icons (`cut`, `upload`, `alert`, `check`), no emoji. In a card `.sgMv` holds floor, unit, "ย้ายเข้าห้อง" and delete on one line on a phone too.
- Gold is for the one main action: "จัดแยกห้องทั้งหมด"; a single group keeps its own gold button. "รวมกับกลุ่มบน" is written out (it was a bare arrow).

## AI room cut (`openCloudSort`, `runCloudAIScan`, `functions/api/ai.js`)
- Prompt asks for the unit number only: `{"room":"433"}` or `{"room":null}`; `max_tokens` 24. No item list, no
  hints (the owner: nothing unnecessary; save Cloudflare AI tokens).
- Every photo is read (`aiTargets`): the owner said time between shots is not reliable for finding room starts
  (2026-12-15), so there is no time-gap skipping. Each read is cheap instead: 384 px image (`shrinkForAI`) from
  `/api/blob` (R2 while staged), one-line prompt, `max_tokens` 24.

## One flow for everyone (2026-12-22, current; read this first)
Owner: "งานคัดรูป ยังไม่สมบูรณ์ … เพิ่มรูป เพิ่มบันทึกมันกลายเป็นว่าแยกกันออกมา", "บางทีก็แสดงรูปคัด บางทีก็ไม่แสดง … ไล่จนกว่าจะได้ flow ที่ดีที่สุด",
"เวลาดูรูปใหญ่อยู่ แล้วจะเพิ่มรูปลงไป มันดันกลายเป็นต้องมานั่งหาจาก gallery อีกรอบ". The admin screen (v5 + gallery) and the user screen (v4) were
merged; `ibvV5`, `IBV.pk`, `IBV.tg`, `ibvUse`, `ibvAtt` are gone. The sections below on IBV v4, v5 and the admin gate are history.
- **Strip**: a unit with waiting photos shows them in *every* item popup (`ibvAtHTML`, `.ibvAt`), however it was opened and whoever looks. `ibvSet()`
  builds the set (`IBV`, kept per unit in `IBVM`) and merges new or removed inbox photos; `render()` refreshes it under an open popup too.
  `IBV.v` is only the big viewer. A used photo stays in the strip for the visit; "ทั้งหมด N" opens the gallery.
- **One pick list**: `RG.pick`, shared by the strip (`ibPick`), the button on the big photo (`.ibvTk`, `ibvTake`), full screen (`ibvBig`, `LB.rg=2`) and the
  gallery. Nothing is picked beforehand, for anyone. The full-screen photo becomes the photo in the popup when it closes.
- **Attach**: a status tap (`stPick`), "แนบ N รูป" (`ibAttach`) or the note's Save (`cmSubmit`). A failed save keeps the picks. Closing with picks asks first.
- **One record per sitting** (`recAdd`, `joinOf`, `joinTo`): photos alone go on the open fix; otherwise words/photos join my own newest record of the
  item when it is under 30 minutes old and has no words yet; new words never mix into older words. A status note's words sit under its
  "สถานะ: …" line (`evTx`). A status tap keeps the text being typed (`itemKeep`).
- "เพิ่มบันทึก / รูป" opens only the note (it no longer opens the gallery by itself, the strip is right above it).
- Which item a photo is on comes from the records (`phOn`), never from memory of this visit.
- `IBV.all` holds every photo of the visit in walk order, `IBV.a` the ones to show: a photo leaves only when it is neither waiting, on a record, nor
  marked used here (`r[2]`). `pull()` never puts a document back to an older version (`d.at<=ATS[k]`); a late sync reply used to drop used photos.
- The strip is repainted only when it changed (`_h`), so a tap is never lost on a button that was just replaced. While photos are sent, `RGBUSY`
  blocks a second tap on that item; the user can go on to the next item and is not pulled back.
- A fix's words, photos, contractor, date and "ลูกค้าแจ้ง" go in one save (`joinTo`).
- Tests: frontend "photo strip…", "photo sorting…", "walk photos…", "room photo gallery…".

## Checking walk photos in the unit page (`IBV`, shipped 2026-12-15, the owner's pick "แบบที่ 4")
This is the only screen for a room's photos. The old triage sheet `roomInboxSheet` (photo grid plus item/status form)
was removed on 2026-12-15 after the owner said "มันซ้ำซ้อนเยอะ อันเก่าอันใหม่".
- `ibvOpen(k)` sets `IBV={k,a:[[inbox id, photo id]],i,pk,tg,end}` and opens even with no photos (empty state `.ibvE`).
  `ibvPh(r)` reads the photo id from `INBOX` first, so an `l-…` id that finished uploading shows its server copy.
  Phone: sticky `#ibvU .ibv` at the top of `#unit` (photo 30vh, thumbnails, swipe, "จบ"). Desktop (>900 px): the
  big photo in `#ibv` inside `#vMap>section` (body class `ibvOn` hides the map), ← → keys, and a bar in the unit panel.
- Tool row `.ibvTl` under the photo: 📷 ถ่ายรูป / 🖼️ เพิ่มรูป (`#ibvAddC`, `#ibvAddG`, a document `change` listener
  calls `ibvAdd`: `uploadOneToInbox` then the new photos join `IBV.a`), and for a photo still in the inbox
  🏠 รูปทั้งห้อง (`ibvWhole`: an `i:-1` note doc, tag "รูปทั้งห้อง") and 🗑️ ลบ (`ibvDel` → `ibDiscard`).
- Tapping the photo opens the lightbox; a tap beside the photo there closes it (no X needed).
- The usual item popup (`itemSheet`) gains one row `ibvAtHTML(i)`: thumbnails to pick several photos (`IBV.pk`, the
  photo on screen first and picked). Picking a status (the `data-st` click) calls `ibvUse`: `promoteIb` sends each
  picked photo to Telegram once, its inbox doc goes, the photo stays in `IBV.a` with its new id so it can go with
  more items. Status ✗ adds them to the open defect's `ph`; other statuses put them on the status note
  (`cmNote(..., phs, st)`).
- "จบ" (`ibvEnd`): if photos were not used, asks "ลบทิ้ง" (`ibDiscard` each) or "เก็บไว้" (stay in the inbox).
- Every way into a room's photos opens the viewer: the hub's room list (`data-ibopen` → `ibvGoRoom`), the 📥 icon
  (`data-rinbox`; tapped again it acts as "จบ"), the "มีรูปรอคัด" bar, and sorting a batch into one room. The owner
  looked for it under "คัดรูป" first (2026-12-15).
- Tests: frontend "photo inbox: quota bar…" (add, delete, whole-unit) and "walk photos open on the unit page…".

## v5 room check (admins only, 2026-12-15; owner: "ส่งให้แค่ admin เห็น เสถียรแล้วค่อยปล่อย public", "หน้าเดิมห้ามพัง")
The owner's real flow: walk the floor room by room, a door-number photo splits the rooms → upload → AI sorts into
rooms → check each room item by item against its photos, attaching a photo only where wanted; fewest taps, zoomable.
- Gate: `ibvV5()` = `ADM()` and the viewer on. Non-admins keep the v4 behaviour above unchanged (photo on screen
  pre-picked, thumbnail picker in the popup); tests check both ("…(non-admin, the shipped screen)…" runs as bob in a
  fresh context, "v5 room check (admins only)…" as alice).
- Desktop: 📎 sits bottom-left of the photo (`#ibv .ibvUse`), because the item popup floats over the photo's right side and covered it; tags (`.ibvT`) sit above it.
- Nothing is pre-picked. 📎 "ใช้รูปนี้" on the photo (`.ibvUse`, `data-ibvuse`) toggles `IBV.pk`; it is also in the
  lightbox (`LB.ibv`, picks `LB.i`). `ibvSync()` repaints the 📎 buttons, strip marks (`.pk`) and the popup row `ibvAt5`.
- The item popup keeps its usual look (owner 2026-12-16: "เอาหน้าเลือก status แบบเดิม" → "หน้าตา popup แบบเดิม";
  a half-height popup under the photo and a docked desktop popup were tried for a day). Its row `ibvAt5` lists every
  room photo to tap (none pre-picked) and "🔍 ดูรูปใหญ่" (`data-ibvzm`) opens the lightbox with 📎 inside.
- Re-renders keep the viewer's `<img>` (`ibvKeep`): no black flash on › or after a status; a new photo swaps in
  once decoded.
- (Until D, 2026-12-16) a status ✓/ยังไม่ติดตั้ง saved and opened the next item, with a "หัวข้อ n/N" chip; removed in D.
  The typed details go on the defect even when it already has the attached photo (the old rule sent them to a note).

## Room photo gallery (admins only, shipped 2026-12-19; replaces room check D)
Owner 2026-12-19: "เอาแบบเดิม แต่ให้มันเป็นปุ่มเช็คลิสต์แบบที่ใช้งานกัน … popup เหมือนเดิม … การกดเพิ่มรูปจะมีรูปเป็น gallery ให้เลือกจากที่แยกห้องมา
… ต้องมีข้อมูลแสดงว่ากำลังเลือกแนบหัวข้ออะไร … อย่าเอารูปหน้าห้องออก … ลบ เลือกหลายรูป select แบบมีตัวเลข … แสดงว่ารูปไหนแนบข้อไหนแล้ว",
then "ใช้ปุ่มเดียวกับ เพิ่มบันทึกเพิ่มรูป" and "ลองดูก่อน … เห็นแค่แอดมิน" (ship without another mockup).
- Admins with walk photos open (`ibvV5()`) see the usual chips (no zone rows, no 📎 on the photo); the photo menu "⋯ จัดการรูป" stays.
- Item popup as usual. "＋ เพิ่มบันทึก / รูป" opens the note form and the gallery `#rgW` (`rgOpen`); the form's photo row has
  the picks (numbered, ✕) and a "🖼️ รูปของห้อง (N)" tile (`rgRow`, `[data-rgo]`).
- `rgList(k)`: the unit's inbox photos (door photo tagged "🚪 หน้าห้อง" from the inbox doc's `door`) plus every photo on the unit's
  records, each tagged with the items it is on (from `ISS`, so tags survive a reload). Already on this item = "✓ ข้อนี้", not pickable.
- Picks `RG={i,pick:[key]}` (`b:<inbox id>` / `p:<photo id>`), numbered in tap order. 🗑 on inbox photos and "ลบ N รูป" for picked
  inbox photos (`rgDel`, confirm, `ibDiscard`). The circle (`.rgNo`) picks; tapping a photo opens the lightbox (`LB.rg`), whose button `.rgLb` picks too (owner: "ไม่เอาแว่นขยาย แต่ให้กดที่รูปเพื่อขยายดู และเมื่อขยายจะเลือกได้เหมือนกัน"). Back / "แนบ N รูป" closes the gallery only (history entry `{rg:1}`).
- Save (`cmSubmit`): `rgTake` promotes the picked inbox photos (Telegram once) and adds them to the record's `ph`; after the save
  `rgDone` deletes the used inbox docs. A failed save leaves the photos in the inbox.
- Sorting a batch keeps door photos by default (`skipDoor:false`; the "skip door photo" box is still there).
- Tests: frontend "room photo gallery (admins only)…" and "desktop room gallery…".

## Room check D (admins only, 2026-12-16 → removed 2026-12-19, replaced by the gallery above)
Replaces the v5 popup flow for admins (`ibvV5()`); everyone else keeps the chips + popup (v4). Old screen untouched.
- `zdHTML(u,s)` in `renderUnitPhone` takes the place of `.cnt`, the item chips (`.grp`) and `.legend`: zone tabs
  (`sections()`; `[data-zz]`, "checked/total", `.dn` when none unchecked), header with "ยังไม่ตรวจ N ข้อ" and
  "เหลือทั้งห้อง N ข้อ ›" (`[data-zleft]` → first zone with an unchecked item), one row per item with 4 inline
  statuses (`[data-zs]` + `data-zi`), "รายละเอียด ›" (`[data-zo]`) opens the usual `itemSheet`, sticky "‹ โซนก่อน /
  โซนถัดไป ›" (`.zF`). State `ZD={k,z}` (starts at the first zone with an unchecked item), `ZX` = row whose ✗ box is open.
- A status goes through `stPick(i,k)` (shared with the popup's `data-st` click): photos picked with 📎 go with it
  (`ibvAtt` no longer needs the popup open in D). ✗ opens `form.zx[data-zf]` in the row (text + `qtChips` + Save →
  `zSave`: text replaces the defect's `t`, newly picked photos are added); a saved ✗ row shows the text and ✏️ แก้.
- Photo tools (owner on the old tool row "ยังไม่เข้าใจการใช้งาน ดูแล้วมัน งง"; mockups ก/ข, picked "เอาแบบ ข"): one
  "⋯ จัดการรูป" button on the photo (`[data-ibvmn]`, `IBV.mn`) opens `ibvMenu()`: 📷 ถ่ายรูป / เพิ่มรูป (`label` for the
  always-present `#ibvAddG`), 🏠 เก็บรูปนี้เป็นรูปทั้งห้อง, 🗑️ ลบรูปนี้, ✕ ปิดรูป (= the old จบ). A click outside closes it.
  `ibvFoot()` is empty in D except the "delete or keep the unused photos?" question; the empty viewer shows
  "📷 ถ่ายรูป / เพิ่มรูป" and "✕ ปิดรูป" directly. Non-admins keep the old tool row.
- Phone: only the photo + strip stay sticky (`#ibvU`); `#ibvF` below it holds only that question, so the list has room.
  Rows have `scroll-margin` so focus/scroll keeps them clear of the photo and `.zF`.
- A redraw while typing in a row's details (sync, another save) keeps the text, focus and caret (`zTyping`/`zRestore` in `renderUnit`); a full run caught the focus being lost.
- v5's auto-next (`ibvAuto`, `ibvNext`, `ibvProg`, `ibvItems`) was removed; the popup now just stays on the item.
- Test: frontend "room check D (admins only)…". `ONLY=<text>` in `tests/harness.mjs` runs one check while working.

## Redesign history
- The old sheet: pick photos, pick ONE item + status, save.
- **v2 (checklist-first) rejected 2026-12-15:** owner: "logic ยังแปลกๆ … มันต้อง simple กว่านี้", look at how
  inspectors really check. Inspection and snag apps record **only defects** (photo → item → status); everything
  else passes.
- **v3 rejected 2026-12-15:** owner: "simple" means simple to USE (the steps), not a new look; keep the web app's
  own UI. Also no: defects-only with "the rest = done".
- **v4 picked and shipped 2026-12-15** (see the section above); old sheet merged into it the same day.
- **v5** (owner: "ใช้ยากมาก … คิดแบบอยู่ในห้อง") mocked, picked ("ทำแบบ v5"), shipped to admins only.
- **2026-12-16 round (owner: "ระบบนี้ ยังใช้งานยากอยู่")**: problems seen: the item popup covers the photo (desktop ~60%,
  phone all but a strip); 63 items = 63 popups. Mockups A (✓⏳✗ on each chip), B (same popup beside the photo / photo
  inside the popup), C (photo-led: area chips + 4 status buttons under the photo). Owner: C is good, but it misses that
  "เรายังดูรูปเลื่อนไปดูเรื่อยๆ … พอลงงานหลักจากรูปแล้ว ก็จะมีการเช็คงานอื่นๆต่อจากรูป ตามเช็คลิสต์ที่แต่ละห้อง";
  asked to scrap it and brainstorm with several agents. Four agent concepts (one-pass scroll with per-area confirm,
  walkthrough zone strip, one-item-at-a-time under the photo, desktop keyboard stream) were merged into two mockups:
  **D** zone checklist beside/under the photo (rows with 4 inline status buttons, zone tabs with counts, ✗ expands
  inline with text and the photo on screen attached, "เหลือทั้งห้อง N ข้อ") and **E** one item at a time under the
  photo (4 big buttons, auto-next, photo swipes freely, full list on demand). Owner picked D.
  The "confirm the rest of this area as done" shortcut from the agents was left out (it is close to the rejected v3).

- Form tile only (badge = picks); edit form has it too (`RG.ed`). `rgBack(k,phs)` returns photos of a deleted record / removed photo to the inbox (`back:1`) when no other record of the unit has them (2026-12-19).
- Walk photos (admins, 2026-12-19): phone = strip on the page, big viewer on top of the item popup; PC = popup docks over the unit panel (`ovU`) so the photo stays visible.

## Opening photos fast (owner 23 December 2026, "เพิ่มการ cache สำหรับเปิดรูป ในตอนคัดรูป เพราะรอโหลดนาน")

- Measured live from the test container: the first open of a photo in a data centre takes 1.0–1.7 s (Telegram `getFile`, then the file), later ones 0.3 s from `caches.default`. A photo is about 140 KB.
- `phWarm` (called from `ibvPaint`) fetches the open unit's full photos three at a time, those after the photo on screen first, then the thumbs and photos of the next unit of the floor that has some. Skipped offline and with the phone's data saver on.
- `/sw.js` keeps the last 400 full photos in the cache `gs-ph` (about 60 MB) and shares one request between the fetch ahead and a tap. Signing out deletes `gs-ph`.
- `phKeep` copies the kept photo to its new id when an upload or a promote to Telegram changes the id.
- While a full photo loads, its small copy fills the same place (`--th`, `data-lo`), in the unit's viewer and in the full-screen viewer. The full-screen viewer also asks for the next three photos.
- Next photo in the full-screen viewer, live photos, two pairs of units: 0.83–0.87 s before for photos not asked for yet, 0.05–0.13 s after. Both runs had the service worker off, so this is the fetch ahead alone.
- Test: "walk photos are fetched ahead and kept…" in `tests/frontend.mjs` opens them with the network off.

## Extra photos (owner 23 December 2026, "รูปที่เหลือจะต้องเก็บแบบทั้งหมดได้ เวลาตรวจครบแล้วรูปเหลือ ทำ gallery แยกหมวด")
- When no item of a unit is unchecked and photos still wait, the bar in the unit reads "ตรวจครบแล้ว เหลือ N รูป" with ดูรูป and เก็บทั้งหมด (`xtrKeep`). Kept photos stay in `inbox` with `x:1` (`XTR` in the page), so nothing that counts waiting photos sees them.
- They show in the unit's gallery under "รูปเพิ่มเติม / Extra photos". The toast undoes the whole step; the large view puts one photo back (`xtrBack`).
- Photos taken while the page redrew itself (network back, someone else's save) were lost without a word, since the redraw threw away the file input. `profile.txt` now brings such an input back for its `change`, in CS, the crew web and LINE.

## The photo in view (owner 23 December 2026 "ยังเป็นขอบที่มองยากอยู่ มีทางอื่นๆไหม", picked C, "ให้มี interactive นะ")
- In both strips (`.ibvS .on` under the big photo, `.ibvPk .cu` in the item popup) the photo in view is larger with the ring of a chosen status, and the others are dimmed to 0.6. Purple with a number still means picked.
- `ibvRefresh(mid)` rebuilds the strips; `stripKeep` puts the old `<img>` back (no blink) and `ibvGrow` grows the new one, shrinks the old one and glides the strip: to the middle for an arrow, only as far as needed for a tap. The strips have a fixed least height, so nothing below them jumps. Reduced motion: no animation.

## Attach buttons count on the first press (owner 23 December 2026 "ปุ่มแนบรูป บางทีต้องกดหลายๆครั้งถึงจะแนบ")
- "แนบรูปนี้" jumped half its width aside when pressed with a mouse (see traps, `button:active`), and a press within 400 ms after an arrow was dropped. It is now in `NAVB` and answers the lift of the finger, like the arrows; a second tap within 400 ms does not take the photo off again.
- `[data-ibgo]` kept its busy key in globals: two attaches at once left the first item on "กำลังแนบ…" until a reload. Both are local now.
- The redraw at the end of a save waits for a press that began after it (`gsIdle(t0)`); `ibvSync` waits while something in the strip is held (`gsHeld`).

## How long a room takes (measured 23 December 2026, audit log of floor 1, rooms 104, 105, 107 to 114, one person)
- First to last save, without breaks over 10 minutes: 10 to 36 minutes a room, median about 20. Looking before the first save is not in the log.
- 28 of about 52 items were ยังไม่ติดตั้ง in at least 9 of the 10 rooms; about 5 items differ from room to room.
- About 17 photos a room and 31 attachments; one area (zone) uses 2 to 3 photos.
- The walk is nearly always entrance, living room, bathroom, kitchen, bedroom, balcony. The place of a photo in the walk alone, tested on
  each room with the other nine, puts 90% of the photos later attached to an item among 39% of the room's photos. No AI is needed for that.
- **What was compared** (upper limits from the log, minutes a room, they overlap): status + photo + words in one save 4.7; words by suggestion 3.0;
  photos of the area first 1.1 to 2.3; repeated ยังไม่ติดตั้ง filled 1.1 to 2.4. No single change halves the time. The log cannot tell looking from being away.
- **Photo leads, list follows was dropped**: 32 of 53 items have no photo attached in a room, so most answers come from the list anyway.
- **Do not move likely photos to the start of the strip**: in the replay it took more steps (1.73) than keeping the walk order (1.38). Mark them and scroll.
- **"เหมือนห้อง X" also copies เสร็จ**: replayed on the 10 rooms it would give 13 wrong values of 360, 12 of them a false เสร็จ. The rule "ยังไม่ติดตั้ง in the
  last 3 rooms of the floor" gave 0 wrong of 286. One person, one floor. Asked the owner.
- Photos used on a record leave the strip after a reload, though half of the attachments use a photo again: keep the walk order when building.

## Checking a room by its list (owner 2026-12-24 "เอาขึ้นหน้าตรวจจริง")

Tried first on /try (two real rooms shown blank, nothing saved; that page and `src/try.js` are gone). In `public/index.html`, above `start()`:

- **Likely photos** (`lkTop`, `lkLk`, `lkAim`, `lkShow`): opening an item brings a likely photo on screen and dims all but the 5 likeliest. Nothing is picked.
  They come from the place in the walk (`LKW`, 10 checked rooms of floor 1). Leaving each room out in turn: a photo that was really attached is among
  the 5 for 90% of 198 items, the very first for 46%. Not measured on other floors. No marks when 5 or fewer photos are left.
- `lkWalk` keeps the walk's order on the device (`gsWalk`, last 12 units), since used photos leave the inbox and a reload forgets them.
- The next-unchecked button (`.nxI`) was removed the same day (owner "ข้อต่อไปไม่ต้อง"); swipe or ‹ › goes on.
- **Leaving** (`ckLeave`): back, phone back and another room ask first, naming what is unchecked, only when this person set 3 or more unchecked items on this
  visit (`CKV`, filled in `applyStatus`). Changing one thing or only looking never asks. The menu (หน้าหลัก, สรุป…) does not ask.
- 2026-12-25 owner "รูปจากช่างไม่ต้องเอาใส่ลงมาให้คัดนะ": "photos of the unit" beside the camera (`rgList`) offers inbox photos and photos on CS's own notes only. A contractor's photo stays on its note; removing it never puts it in the inbox (`rgBack` is not called for `crew` notes). The unit gallery still shows all.
- 2026-12-25 owner "เปลี่ยนเช็คลิสต์ไม่ได้ ออกไม่ได้", "ไม่รู้ค้างหน้าไหนขึ้นทุกอันเลย": photos chosen for one item stayed in `RG` after leaving it, so `sheetDirty()` was true on every later item. `RG` now holds unit, item and edited record (`k`, `i`, `ed`); `rgIs()` checks all three, `itemSheet` and a yes to the question drop it, `rgLive()` drops photos that are gone from the inbox. The question lists what is waiting (`sheetLeft()`).
- The unit page's photo strip (`.ibv.cmp`) scrolls with the page. Stuck to the top it lay over the unit's ✕ ‹ ›. A tap on the photo already chosen opens it large.

## AI ลงผลจากรูป (เจ้าของเลือกแบบ A "A สิ" 25 ธ.ค. 2026)
- เจ้าของ: "ให้ เอ็งนั่นแหละเป็นคนลงข้อมูลจากรูปที่จะส่งให้คัด เป็นห้อง เป็นหมวด เป็นข้อ … ลงรูปไว้ให้ พร้อมคำตอบ … มี % ให้ดูว่ามั่นใจแค่ไหน", "เอา opus 5.6", "งานนี้ต้องการความไว … ตั้งค่า ai ให้ตามเหมาะสม"
- แบบ A ไล่ตามหมวดและข้อ ปุ่มยืนยันรวมของหมวดไม่รวมข้อ "เสร็จ" และข้อที่ให้คนดู (กันเผลอกดเสร็จหมด) ต้องกดทีละข้อ
- คำตอบของ AI เก็บแยกจาก `r2`/`issues` จนกว่าคนจะยืนยัน ไม่ทับผลที่ทีมลงแล้ว
- % มาจากการทายย้อนหลัง 242 ห้องที่ลงครบ (ชั้น 1–4, 6, 9–12) เทียบคำตอบกับ 5 ห้องล่าสุดของชั้นเดียวกันที่ตอบแล้ว: ตรงกัน 5/5 → เสร็จ 94, ยังไม่ติดตั้ง 99, ต้องแก้ไข 96 · 4/5 → 78, 91, 79 · 3/5 → 56, 58, 64 · รูปขัดกับห้องอื่นใช้ 67 (4 จาก 6 จุดเท่านั้น ตัวอย่างน้อย) · ต่ำกว่า 90 ให้คนดู
- ตั้งค่า: effort ต่ำ, แบ่งห้องได้ไม่เกิน 4 คำขอส่งพร้อมกัน (รูปหนักแบ่งน้อยลง กันหน่วยความจำเต็ม), แคชรูปร่วมกัน, สำรองรุ่นอื่นเมื่อถูกปฏิเสธ ยังไม่ได้วัดเวลาและค่าใช้จ่ายจริงเพราะยังไม่มีคีย์
- ฝั่งเครื่องแม่ข่าย `functions/api/airead.js` (`POST /api/ai/read`) เขียนคำตอบลง `docs` col `airead` เท่านั้น ห้องละ 1 รายการ ลบเมื่อเกิน 14 วัน อ่านได้ไม่เกิน 40 รูป 9 MB ต่อครั้ง ห้องหนึ่งอ่านซ้อนกันไม่ได้ (409)
- คีย์คือ secret `ANTHROPIC_API_KEY` ของ Worker `cs` เจ้าของใส่เองใน Cloudflare ห้ามส่งในแชต ไม่มีคีย์ = `/api/me` ตอบ `ai:false` แล้วปุ่มทั้งหมดซ่อน
- หน้าจอ: ปุ่มในหน้าห้อง (`aiBar`) และในคัดรูป (`aiHub`) เปิด `aiSheet` · รูปที่จัดเข้าห้องแล้วอ่านให้อัตโนมัติ (`aiAuto`) · กดยืนยันจึงลง `r2`/`issues` พร้อมแนบรูป กด ✓ ซ้ำหรือ "เลิกทำ" เพื่อถอน · % ต่ำกว่า 90 หรือรูปขัดกับห้องข้างๆ ขึ้น "ให้คนดู"
- 25 ธ.ค. 2026 เจ้าของ: "อ่านให้เลยได้ไหม จากนี้ ลงข้อมูลเลยไม่ต้องใช้ api" → Claude อ่านรูปเองในแชต แล้วเขียนคำตอบลง `docs` col `airead` (รูปแบบเดียวกับ `airead.js`, `by:"Claude"`, `st:"ok"`) ด้วย `wrangler d1 execute --remote --file` แบบ `ON CONFLICT DO NOTHING` ไม่แตะ `r2`/`issues` หน้าจอแสดงได้แม้ไม่มีคีย์ · ใช้เฉพาะข้อที่ยังไม่ตรวจและรูปที่ยังอยู่ใน `inbox` ข้อที่ไม่เห็นในรูปใส่ `0`
- แก้รูปในแถวได้ (25 ธ.ค. เจ้าของ: "รูปไม่แสดง แก้ไขรูปเพิ่มรูปจาก gallery ยังไง"): เปิดแถวแล้วมีรูปทั้งห้องให้แตะเลือกหรือเอาออก กับปุ่มถ่ายรูปและคลังภาพ (`aiPkH`, `AIO.ib`, `STASH.aiP`) ลงพร้อมสถานะผ่าน `aiGo` แถวที่ไม่มีรูปเป็นปุ่ม "เพิ่มรูป" แถวที่ตรวจแล้วแสดงรูปจากบันทึกจริง (`aiPhs`) เลขรูป `p…` ที่ไม่อยู่ในกล่องและไม่อยู่บนบันทึกถือว่าไม่มีรูป (`aiPh`)
- ทุกแถวมี % (`AICF` มีค่าของห้องที่ตอบเท่ากันด้วย) ข้อมองไม่ชัดแสดง % ของคำตอบห้องข้างๆ และเป็นสีส้มเสมอ ไม่เข้าปุ่มยืนยันของหมวด
- ปุ่ม "รูปที่ถ่ายไว้ N" ในแถว (เจ้าของ: "คลังที่ว่าคือคลังจากที่ถ่ายๆมาอยู่แล้วนะ เผื่อว่า ai ดึงมาไม่หมด") เปิดคลังรูปของห้องตัวเดียวกับหน้าข้อ (`#rgW`, `aiGal`, `RG.ai`) เลือกแล้วกลับมาที่แถวเดิม ไม่มีปุ่มลบรวมเพราะรูปถูกเลือกไว้ก่อน · `rgList` รวมรูปเพิ่มเติม (`XTR`) ด้วยทุกที่ ใช้แล้วออกจากรูปเพิ่มเติม (`ibOf`)
- วิธีอ่านรูปโดยไม่ใช้ API ดู [photo-reading](photo-reading.md)
- เทสต์ใช้ `fakeAI()` ใน `tests/harness.mjs` (`suite(..., { ai: true })`) ไม่เรียกของจริง
