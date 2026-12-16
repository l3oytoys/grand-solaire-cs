# Open items: ask the owner first

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

1. **Room renumbering to the new boxed numbers.**
   - Owner: "เดี๋ยวรอคนเช็คก่อน … ถ้าเค้าข้ามห้อง s แสดงว่าเลขห้องใหม่". Wait until the site checker has entered data, then look whether they skip the S rooms.
   - Undecided: floors 2–3 extra rooms (222–231, 350–353), and the 1051–1053 vs 1050 duplicates.
2. **"ถ่ายรวม" + AI:** now the owner's chosen workflow (2026-12-15), see [photo-inbox](photo-inbox.md). The room-checking redesign waits for their pick of the mockups.
3. ~~**Map performance step 2** ([verify-live](verify-live.md))~~ — **Done** (2026-12-13: `STCACHE`, `CELLC`, `byFl`, `u._ord`, `content-visibility: auto`, `snapDoc`).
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

## LINE contractor app (LIFF), design sent 2026-12-16, waiting for the owner's answers
- Owner: contractors type a command in the LINE group (`#ติดตั้ง`, `#install`, or others set by admin) → bot answers with a button → LIFF page: floors → rooms with unit types → room items of their trade → status + photos + note; saved into the CS web app; LINE name/picture from LINE.
- Must use **office-v2**'s LINE channel (owner: "ไม่ใช่มันต้องเป็น officev2"), not worker `delicate-tooth-03c8`.
- Owner 2026-12-16 added: contractor entries must show in the CS app with who entered them; contractors can view the 📐 type plan and 🏢 floor plan (same `/plans/` images). Mockup ⑥–⑧: plan tabs in LIFF, item history row with LINE avatar + "ช่างไฟฟ้า · LINE" badge, CS list "งานจากช่าง".
- Owner answers 2026-12-16: (1) office-v2 bot already runs (stock requests) in many groups; (2) contractor "done" must be re-checked by CS, contractors see their history; (3) many groups already, any can call; (4) contractors = our own team **goi**, first job **ตู้อ่าง** (items_extra `cmxg6kud6e2v`, trade `fu`; 140 units `w`, 2,403 unchecked).
- office-v2 facts: webhook `functions/api/webhook.ts`; any `flex_templates` row with `trigger_str` (comma list) and a stored payload replies without code changes (Admin > LINE Flex), so `#ติดตั้ง,#install` = one new template with a LIFF button. Group registration pattern `@ตั้งกลุ่มเบิกของ` exists. LIFF auth = access token verified against `LINE_CHANNEL_ID_V2`.
- **Superseded 2026-12-16 by owner:** no CS pass/fail. Contractor "installed" = done immediately in CS; CS gets a **NEW badge** (map cell, item row, "ใหม่จากช่าง N" bar), cleared per CS user when they open it. Responsible party for the item = team goi. Teams are generic: more LINE contractor teams later, each with its own items (mockup Ⓐ–Ⓓ).
- (old) Design ⑨–⑬: new status "ช่างแจ้งเสร็จ · รอ CS ตรวจ" → CS pass/fail; batched LINE digest to a CS group; fail goes back to the contractor + LINE message; contractor history tab.
- Old open line: can bot webhook move to cs (office-v2 webhook already used?); contractor marks "installed" directly or waits for CS check; which LINE group; trades list.
