# Grand Solaire CS: UX, workflow and document audit

Goal (operator): everyone records work on a phone or on paper as simply as possible. Records stay formal and easy to check because there are legal stakes. CS chases contractors room by room, then handles customer inspection and handover.

Method: a scratch copy at `/tmp/claude-0/s/523474919008/scratchpad/audit/ux-repo` ran on wrangler dev with local D1 and R2. Seed data came from `units.json` (2,024 units), plus defects entered through the UI on floors 11 and 12. Playwright drove an iPhone 13 profile (390x664) and a 1366x850 desktop. The scripts are in `/tmp/claude-0/s/523474919008/scratchpad/audit/uxs/` (s1 to s12, seed.js, lib.js) and can be rerun. Screenshots and PDFs are in `/tmp/claude-0/s/523474919008/scratchpad/audit/ux-shots/`. A tap counts one finger action: a tap, picking from a dropdown (2), typing one field (1), or attaching a photo (2).

Overall verdict: recording and finding things is good. The phone checklist is clear, the "งานแก้ไข" list filters by contractor in 3 taps, and the customer form has a proper legal clause and three signature boxes. The weak points are (a) too many taps per item, (b) no locked inspection record, so the paper report is rebuilt from live, editable data, (c) the contractor loop is not closed, because "contractor reports fixed, CS re-checks" has no way in from the UI and the stage pipeline is not tied to the defect workflow, and (d) the one step that can never be undone has no confirmation.

---

## Job 1. CS inspector records a full 29-item checklist on a phone, 3 defects with photos

Measured: **104 taps, 44 s scripted** for room 1205 (s3.js). A person will take several minutes.

| Step | Taps |
|---|---|
| Find the room (tap search, type "1205"; an exact match opens the room) | 2 |
| Each item that passes: open item, tap "เสร็จ", close the sheet | 3 x 26 = 78 |
| Each defect: open item, "ติดตั้งแล้ว ต้องแก้ไข", type text, attach photo (2), save, close | 7 x 3 = 21 |
| Record the "CS ตรวจห้อง" step (separate; the dropdown defaults to the *next* stage, so it must be changed) | about 5, not in the 104 |

Screens: `02-unit-open.png`, `03-item-tap.png`, `04-defect-after-x.png`, `05-defect-form.png`, `07-unit-after-full.png`.

Friction:
- No "the rest are done" action. 26 of the 29 items need the same 3 taps each. A "ผ่านที่เหลือทั้งหมด" button per category or per room, followed by a tap on the exceptions, would bring this to about 35 taps.
- The item sheet stays open after a status tap (line 1115 calls `itemSheet(i)` again), so every passed item costs an extra close tap. "Pass" should close the sheet, or move to the next item.
- Nothing marks the inspection as finished. The inspector never "signs off" the room. The step "CS ตรวจห้อง" is a separate form that saves only date, text and photos, not the 29 results (`saveCs`, line 2054). The legal record of what CS saw that day exists only as rows in the audit table.
- Each status tap also writes a note ("สถานะ: เสร็จ") into the item history (line 1115). After one room the history shows 25 entries, and "งานแก้ไข → ทั้งหมด" counts 33 rows for 10 real defects (`21-fix-plumbing.png`).
- Photos appear only inside the item sheet. Chips on the room view do not show that a photo exists.
- Long-press on any chip (easy to trigger while scrolling) opens project-wide settings: rename, change category, "ไม่มีในแบบ 1B-A", "เอาออกทุกห้อง" (`72-longpress-menu.png`). "ไม่มีในแบบ 1B-A" applies in **one tap with no confirmation** (line 1350) and hides the item in every room of that type. Every logged-in user sees these actions, not only admins.
- Empty "อื่นๆ" heading with no items (`07-unit-after-full.png`).
- Small targets on the room screen: next-room button 70x36, "+ บันทึกขั้นตอน" 128x38, plan icon 34x26, edit pen 32x32, type pill 51x28, sheet close 36x36. Chips are 44 px tall (good). Status text under chips is 11 to 11.5 px. Count labels and the ring % are 10.5 px.
- Due date is free; the inspector is not prompted for it, so most defects have none and nothing ever shows as "เลยกำหนด".

## Job 2. Send one floor's defects to a contractor, then mark fixed and re-check

Send (s4.js, `09-menu.png`, `10-send-sheet.png`, `11-send-plumbing.png`, `12-send-marked.png`): **8 taps** on a phone. Menu, "ใบงานส่งช่าง", choose contractor (2), "เฉพาะงานที่ยังไม่ได้ส่ง", copy, confirm-sent (2).

Friction:
- **The send sheet cannot filter by floor.** Choosing "ประปา" for floor 12 also pulled in room 1105 on floor 11. `jobsFor` filters only by trade, team and sent (line 1460). The fix list has no floor filter either. The search box matches substrings, so "12" also matches 312, 1112 and so on.
- On a phone the header buttons "ใบงานช่าง / Excel / พิมพ์" are hidden (CSS line 326), so the main jobs sit two levels deep in the menu.
- The job text is plain text with emoji and no photos, no job-sheet number, no contractor company and no reply instruction. The photo count is computed (`ph`) but never printed.
- After "confirm sent" the button keeps the text "แตะอีกครั้งเพื่อยืนยัน", the dropdown still shows "(5)", and because "unsent only" is ticked the textarea now reads "ไม่มีงานที่ต้องส่ง 👍". The text the user just copied disappears from the screen (`12-send-marked.png`).
- Marking jobs as sent does **not** move the room to stage "ส่งผู้รับเหมาแก้". The dashboard showed "ส่งผู้รับเหมาแก้ 0" while 9 defects were marked sent (`60-dash-desktop-full.png`). To keep stages right, CS must record a locked step in every room by hand (about 5 taps per room), which duplicates the work.

Re-check (s5.js, `21-fix-plumbing.png`, `22-fix-after-done.png`): "งานแก้ไข" tab, choose contractor, then **1 tap "เสร็จ" per defect**.
- That single tap closes the defect and the log writes "✅ ตรวจผ่าน ปิดงาน" under whoever tapped. There is no confirmation, no undo, no after photo and no record of who did the repair. The button is 54x36.
- **The state "ช่างแจ้งแก้แล้ว รอตรวจ" (fixed, awaiting re-check) cannot be reached from the UI.** The only buttons that set it (`data-fix`, line 862) render in a `renderUnit` branch that never runs, because line 867 always routes to `renderUnitPhone`. The long-press action `ifix` is never offered. On a defect row long-press gives only edit and delete. Checked at runtime (s12.js: 0 `data-fix` elements; context menu actions `iedit`, `idel`). The dashboard card "แก้แล้ว รอ re-check" will therefore always show 0, and after-photos (`ph2`) can never be added.

## Job 3. What does contractor X still owe, room by room

**3 taps** on a phone: tab "งานแก้ไข", choose the contractor (2). Grouped by room with the description, who reported it, and the sent date (`21-fix-plumbing-full.png`). This is the best-working job.
- Missing: how long each item has been open since it was sent ("ค้าง 12 วัน"), sorting by age, and overdue counts while no due dates exist.
- "Contractor" here means a trade (ประปา, ไฟฟ้า), not a company or person. The team cannot answer "what does บริษัท ก. owe" when two firms share a trade.
- Segmented tabs and the "เสร็จ" button are 36 px tall.

## Job 4. Print a formal room report and a customer handover document

Desktop: search room, "พิมพ์", choose the type, tick "ใส่สถานะปัจจุบัน", print. **4 to 5 taps** (`30-print-sheet.png`). Phone: the same through the menu, 6 to 7 taps.

PDFs (A4, real Thai fonts, Thai renders correctly in all of them):
- `40-room-1205.pdf`, room checklist. Good: logo, project, unit, floor, type, sqm, progress, sections, contractor column, inspector signature line, print date.
  - Inspector name and inspection date stay blank lines even when current status is printed. The system knows them (Nok, 9 Dec 15:33).
  - ✓ and ✗ are both faint light grey, so a defect does not stand out (same in `44-floor-12.pdf`).
  - No item numbers, no page "1/1", no document number, no photos of the defects.
  - Built from live data. The same "report" printed next week shows different content and nothing marks which version it is.
- `41-cust-1205.pdf`, customer inspection and handover. Strongest document: doc no. GS-1205-R1, buyer name and phone lines, a re-check section for earlier items, initials, meters, keys, three result options, a legal clause that keeps the buyer's rights, three signatures, and a "2 copies" footer.
  - Page 2 has no header (unit, doc no.) and page 1 has no footer, so separated pages cannot be matched. No "หน้า 1/2". Buyer initials appear only on page 1.
  - No company legal name or address ("บริษัท" only). The signature boxes have no date line.
  - The document number is not stored anywhere. Printing it is not logged, so the team cannot prove which version the customer signed.
  - The re-check section lists only items flagged "ลูกค้าแจ้ง". CS defects still open in the room are not shown to the buyer.
  - A stray "." sits at the bottom left of page 1.
- `42-fix-pl.pdf`, contractor sheet. The weakest: no logo or project header, emoji in the title, no job-sheet number, no photos, one short "ผู้รับงาน ____ วันที่ ____" line, and no CS re-check signature or date per row.
- `43-summary.pdf`: no logo. It gives the floor table and the team table but no stage pipeline (ready, sold, customer, handed over) and no contractor table.
- `44-floor-12.pdf`: fits on landscape A4 with vertical headers and repeats the header on page 2. The faint marks are the main problem.

## Job 5. Customer inspection round and handover

(s7.js, unit 826, sold) `51-cs-sheet.png`, `52-cs-cust-filled.png`, `53-cust-defect.png`, `54-hand-sheet.png`, `56-step-history.png`.
- Customer round 1 with a note and a photo of the signed form: **10 taps**. The default result is "มีจุดให้แก้".
- Each customer defect: **6 taps**, using the "👤 ลูกค้าแจ้ง" tick.
- Handover: **4 taps**.

Friction:
- **Saving a locked step (cs_log) takes one tap with no confirmation.** Only small grey text under the button says it cannot be changed. Deleting a photo needs two taps; writing a permanent legal record needs one.
- **Handover saved while the customer's defect was still open, the last round's result was "มีจุดให้แก้", and no signed document was attached.** There was no warning (`56-step-history.png` shows the open ฝักบัว defect under "ส่งมอบ / โอนแล้ว").
- **A saved step appears twice on screen until reload.** The DB holds one row (checked in the audit table). Adding a note took the list from 3 to 4 entries instead of 3 (s8.js). A user who sees two locked handover entries will think they made a permanent mistake.
- Nothing is captured as data: buyer name, who attended, meter readings, keys, appointment date for the next round, emails sent. These live only on paper and in a photo of the paper.
- The step dropdown offers every stage in any order (a handover can be recorded on an unsold room), and the date field allows backdating with no reason.

## Job 6. Manager checks progress across the building

1 tap on "สรุป" (`60-dash-desktop-full.png`, `60-dash-phone.png`). The layout is clean: KPI cards, a floor bar chart, stage counts, open defects by contractor, the most common items, and a team table.
- "2,014 / 2,024 ห้องที่ตรวจแล้ว **100%**" rounds 99.5% up and reads as done.
- The stage counts disagree with the defect data ("ส่งผู้รับเหมาแก้ 0", "ผู้รับเหมาแจ้งแก้เสร็จ 0" while 9 defects were sent) because stages are entered by hand.
- No aging and no "who is late": oldest open defect per contractor, rooms waiting longest, rooms ready but with no customer appointment.
- Mixed language: "แก้แล้ว รอ re-check", "Room Ready (ผ่านครบ)".
- Who-did-what log (`62-log.png`) reads well. It lists "(command line)" as a person in the filter.

## Other observations

- Settings menu items ("แบบห้อง", "จัดการห้อง", "ช่างประจำรายการ") show for every user. Only "ผู้ใช้งาน" is admin-only.
- Map cells on the phone are 12x12 px. Search works around this, but the "แตะห้อง" instruction at the top suggests tapping the map.
- Top tabs are 36 px tall, the map mode toggles 30 px, the account and menu buttons 40 px. Floor labels and percentages on the map are 11 px.
- Terms: "ผรม." (contractor abbreviation) in forms, translated as "Job" in English. Use "ผู้รับเหมา / Contractor". "ใบงานช่าง" and "ใบงานส่งช่าง" name the same feature in two places.
- Excel photo links point to `/api/blob/…`, which needs a login, so an outside recipient (contractor, legal) cannot open them.
- Dead code worth telling the bug auditor: `pRow`, `grp` and `sec` in `renderUnitPhone`, and the whole non-phone body of `renderUnit` including `issueHTML`'s fix, pass and not-passed buttons.

---

## Ranked changes

### Quick wins (no product decision needed)

1. **Ask before saving a locked step, and warn on handover with open items.** The button becomes "แตะอีกครั้งเพื่อบันทึกถาวร" and shows a one-line summary (unit, step, date). If the room has open defects or the last customer round was not "รับห้อง", ask first. Benefit: no permanent wrong legal entries from a slip of the finger.
2. **Fix the duplicate display of a just-saved step** (it shows twice until reload). Benefit: staff do not think they made a permanent duplicate.
3. **"ผ่านที่เหลือทั้งหมด" per category and per room, and close the sheet when Pass is tapped.** Benefit: the 29-item checklist drops from 104 to about 35 taps, roughly a third of the time per room.
4. **Add a floor filter to "ใบงานช่าง" and to "งานแก้ไข"**, and make the room search match exactly when 3 to 4 digits are typed. Benefit: "floor 12, plumber" becomes one sheet with nothing extra.
5. **Make the fix-list "เสร็จ" button honest.** Rename it "ตรวจผ่าน", make it 44 px, give 5 seconds of undo, and offer an optional after photo. Benefit: a close-out is a real re-inspection record, and mistaken taps can be undone.
6. **Limit long-press project settings to admins.** Rename, move, "ไม่มีในแบบ" and "เอาออกทุกห้อง" become admin-only, and "ไม่มีในแบบ" asks for confirmation. Hide the settings menu items for non-admins. Benefit: an inspector scrolling a checklist cannot change the checklist for hundreds of rooms.
7. **Make printed documents look formal.**
   - Print ✗ marks bold dark red and keep ✓ grey.
   - Number the items 1 to 29.
   - Put "หน้า x/y" and the doc number in the header and footer of every page.
   - Fill in the inspector name and date when current status is printed.
   - Add the company legal name.
   - Add a date line to each signature.
   - Remove the emoji from titles.

   Benefit: papers a lawyer or a buyer can read at a glance, and pages that can be matched when separated.
8. **Upgrade the contractor job sheet print.**
   - Add the logo and project header.
   - Give each sheet a number.
   - Add defect photo thumbnails.
   - Add per-row "แก้เสร็จวันที่" and "CS ตรวจผ่าน / ลงชื่อ" columns.
   - Add signatures for contractor and CS.

   Benefit: one paper the contractor signs on receipt and CS signs on close.
9. **Fix the send sheet after "mark sent".** Reset the confirm label, keep the copied text visible, and refresh the counts. Benefit: no confusion about whether it worked.
10. **Raise tap targets and text size.**
    - Tabs, segmented controls, the next-room button, the edit and plan icons, the sheet close button and the "เสร็จ" button go to at least 44 px.
    - Text under chips and counts goes to at least 13 px.

    Benefit: one-handed use on site.
11. **Stop writing a "สถานะ: …" note on every tap,** or hide those notes from "ทั้งหมด" counts and item history. Keep them in the audit log. Benefit: the history shows real events and the defect counts are right.
12. **Fix wording.**
    - "ผรม."/"Job" becomes "ผู้รับเหมา"/"Contractor".
    - "แก้แล้ว รอ re-check" becomes "แก้แล้ว รอตรวจซ้ำ".
    - Show 99.5%, not 100%.
    - Use one name for "ใบงานช่าง".
    - Hide empty categories.
    - Drop "(command line)" from the people filter.

### Bigger changes

13. **Make "ปิดการตรวจ / Finish inspection" create a locked snapshot.** One button at the bottom of the room saves a cs_log entry holding:
    - inspector and time
    - round number
    - all 29 results
    - defect texts with photo IDs
    - a document number

    The room report prints from that snapshot, with a "version / round" label. Benefit: the legal record shows exactly what was found that day and does not change when the live checklist changes later.
14. **Bring back "ช่างแจ้งแก้แล้ว → CS ตรวจซ้ำ ผ่าน/ไม่ผ่าน" with after photos.** Today no UI reaches it. Put "ช่างแจ้งแก้แล้ว" on each fix-list row, then "ผ่าน / ยังไม่ผ่าน" with an after photo. Benefit: before and after evidence per defect, and a real "รอตรวจซ้ำ" queue for CS.
15. **Drive room stages from the work instead of re-entering them.** Marking jobs sent moves rooms to "ส่งผู้รับเหมาแก้". All of a room's defects reported fixed moves it to "ผู้รับเหมาแจ้งแก้เสร็จ". All items passed suggests "ห้องพร้อม". Locked entries still record who confirmed. Benefit: no double entry, and the dashboard pipeline becomes true.
16. **Add contractors as companies with chase data.**
    - Each contractor has company, contact and LINE details.
    - Each send gets a job-sheet number.
    - Track days since sent, with an overdue list per contractor.
    - Share a no-login link or PDF with photos per job sheet.

    Benefit: "who owes what, and since when" in one screen, and contractors see photos.
17. **Build a customer module (after the product questions below).**
    - Appointment date per round.
    - Buyer name.
    - Result.
    - A checklist of required documents per round, with signed-scan upload per page.
    - Handover fields captured as data: meters, keys, cards, remotes.
    - Email or LINE status.
    - Block handover until the required documents are attached, or record an override reason.

    Benefit: the after-inspection process becomes trackable and auditable, not just photos of paper.
18. **Add roles: inspector, supervisor (can close or pass), admin (settings), viewer (manager or legal).** Benefit: a clear accountability chain for a legal record.

## Product questions for the team (customer service after inspection)

1. After a customer inspection, who gets an email, and what is in it? Buyer, sales, legal, developer, bank? Is it sent per round or only at handover? Should the app send it or only log that it was sent?
2. Which scanned documents must be kept per room? For example: signed inspection record for each round, handover certificate, key receipt, meter photo, power of attorney, ID copy. Which are required before handover can be recorded?
3. Who signs what? Buyer, authorised person, CS, witness, project manager, contractor. Is a signature on the phone screen acceptable, or must it be wet ink then scanned?
4. Do you need the buyer's name and phone number inside the app? It currently excludes personal data on purpose. If yes, who may see it, and for how long is it kept (PDPA)?
5. Is "ส่งมอบ" the same event as "โอน" (title transfer at the Land Office)? Should they be two separate steps with separate dates and documents?
6. How many days does the company promise to fix customer-reported items in? Should the app track that deadline per room and warn before it passes?
7. When a customer does not show up ("ไม่มา / เลื่อน"), does that count as a round? Who reschedules, and should the next appointment be stored?
8. For contractors: is a "contractor" a trade or a named company? Can two firms share a trade on different floors? Do contractors ever log in or reply, or does CS always enter their "fixed" report?
9. Who is allowed to close a defect as passed: any CS, only the inspector who raised it, or a supervisor?
10. Does the printed room report need a company signature or a project manager's approval to be a valid record? Or is the inspector's signature enough?
11. Must document numbers follow an existing company format and run in sequence? Must every printed or issued document be logged?
12. Is a wrong locked entry corrected by a new entry (as now), or does it need a supervisor's "void" stamp that shows next to the original?
