# Open items: ask the owner first

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

1. **Room renumbering to the new boxed numbers.**
   - Owner: "เดี๋ยวรอคนเช็คก่อน … ถ้าเค้าข้ามห้อง s แสดงว่าเลขห้องใหม่". Wait until the site checker has entered data, then look whether they skip the S rooms.
   - Undecided: floors 2–3 extra rooms (222–231, 350–353), and the 1051–1053 vs 1050 duplicates.
2. **"ถ่ายรวม" + AI:** now the owner's chosen workflow (2026-12-15), see [photo-inbox](photo-inbox.md). The room-checking redesign shipped 2026-12-24 (`8734dab9`).
3. ~~**Map performance step 2** ([verify-live](verify-live.md))~~ — **Done** (2026-12-13: `STCACHE`, `byFl`, `u._ord`, `content-visibility: auto`, `snapDoc`).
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

## LINE contractor app (LIFF)

The 2026-12-20 decision adds a separate [browser front end](crew-app.md) with CS-issued contractor IDs alongside the existing LIFF interface. Earlier ideas about a shared interface or LIFF styling below are historical.
- Built 2026-12-16 (deployed 3d08734e; live `settings/crews` = team goi with `cmxg6kud6e2v` ตู้อ่าง), see [crew-app](crew-app.md). LIFF `2003699901-bsMFjuhv` set; office-v2 `flex_templates` row `fx_crew` (`#ติดตั้ง, #install, #ช่าง`) opens it. Next: the owner tries it with team goi.
- Two Telegram bots (owner 2026-12-19): the group bot keeps photos (`TG_BOT_TOKEN`, used by upload.js, thumb, tg.js, crewtg.js); the older bot outside the group (the owner named @gs_cs_bot) should send alerts such as join requests. Plan: a second secret (e.g. `TG_ALERT_TOKEN`) that crewtg.js uses for alerts and its own webhook, falling back to `TG_BOT_TOKEN`. The owner adds the token in the Cloudflare dashboard (never in chat).
- One shared app with a different look per role (owner 2026-12-19 "ต้องทำแอพเดียวแล้วใช้ร่วมกันเลย…หน้าตาของแต่ละคนแตกต่างกัน"; "ใน line liff น่าจะไม่เวิร์ค"): not decided.

- Contractor app restyle in the GPT design (mockup 2026-12-19, scratchpad only): owner said keep the current look for now ("เอาตามเดิมก่อน อันนี้แค่ถาม").

## Contractor team page (2026-12-20)
Built: per-team view/work (GPT-style page), moves removed. Not built, ask first: "preview as this person" from the GPT mockup; telling contractors in the app which teams are view only before they switch.

## Easy prototype vs /crew (2026-12-20)
Owner: "งานที่ gpt ทำไว้ … จะเอามาใช้จริงแทน line liff เพราะใช้ไม่ได้กับช่างทีมอื่น". /crew (live since 9f6ff36) already works without a LINE group, on real data, with team rights and floors (moves removed in bca5877). Easy (`prototypes/crew-preview`) is a separate fix-ticket app on fake data: overview dashboard (open fixes, by floor and trade), rooms/floors lists, follow list, A4 print, trade-based routing from CS `tr`. Asked the owner which Easy parts to bring into /crew.

## Stop LINE, contractors use /crew as an app (owner 2026-12-21)
Owner: "จะเลิกใช้ของ line ให้ใช้แอพนี้ เพียงแต่ว่าเราจะติดตั้งเป็น app อย่างไร ในเมื่อ cs ก็ใช้ link เดียวกัน". Built 2026-12-21: /crew installs as its own app "GS ช่าง" (see crew-app). Domain: owner said not yet (2026-12-21: a short own domain, ~$10/yr via Cloudflare, would be bought by the owner). Updated 21 Dec: 1 web account in D1. Confirm who still needs web access before retiring LINE. See the [crew gap review](crew-gap-review.md).

## Crew web: open outside LINE, offer to install (2026-12-22: live for crew app admins only)
Owner: "ทำเวปช่างให้บังคับเปิดจาก browser ที่ไม่ใช่จากไลน์ หรือ อื่นๆ … เด้งให้ติดตั้งแอพอะไรแบบนี้อะ". Then "ทำตามแบบนี้แล้วขึ้นเว็บช่างจริงให้admin ทดลองก่อน". Built as below behind `D.adm`; to open it to everyone, drop `D.adm` from `leaveApp`, `offerInstall` and the menu button, and run the LINE jump before the sign-in form so people sign in once. First wait for the owner's word on a real Android and iPhone:
1. LINE browser (UA `Line/`) on /crew: go to the same URL with `openExternalBrowser=1` (LINE's URL scheme guide; it does not work on LIFF URLs). If the page is still in LINE with the flag already there, show the "เปิดใน Chrome / Safari" page, never a loop. Messenger, Facebook and Instagram have no such flag: that page with คัดลอกลิงก์.
2. Before leaving, send anything still in that browser's `gsCrewQ` queue: storage and the login are separate per browser, so unsent work would stay behind and people sign in once more.
3. After sign-in, phones not in standalone mode get an install sheet: Android `beforeinstallprompt` button, iPhone three steps. It can be put off and comes back later; it is not forced, because iPhone cannot be installed by a button and a page cannot tell that it was.
4. LIFF (/liff) and CS are not touched. The jump out of LINE cannot be tested here: try it on a real Android and iPhone.

## CS: search everything (B picked and built 2026-12-22, see features.md)
Owner: "ใส่ functions search ทั้งหมด ให้ cs ด้วย". Same reach as `find2` in crew.html, over all teams: rooms, jobs/areas, notes, people. **A (recommended):** the box `#fQ` takes words too, results under it (phone: in place of the map); a typed number keeps working exactly as today. **B:** a magnifier in the header opens a sheet, usable from every tab; `#fQ` stays as it is. `#fQ` has `inputmode="numeric"` (A must change it) and is hidden in รายการ.

## Crew web desktop, own profile photo and name, CS layout (asked 2026-12-22): done
- Crew desktop design B, own photo and name (`/api/avatar`, `/api/name`) and CS layout B are all live (see [log](log.md)).
- Still offered, not asked for: a label "ในแบบ 4-31" on plan floors 8-35 (the same floors, see data-facts.md).

## Pins on photos, then AI suggestions (asked 2026-12-23, waiting for the owner)
- Owner: "อยากได้ระบบ จิ้มที่รูป ชีจุด บอกดีเฟค เหมือนที่ gpt ทำแต่ว่าจะต้องง่ายกว่านี้", then an AI that marks each job in a photo and people who only check, as cheap or free as possible.
- GPT's version is `pins` in prototypes/walk/template.html: pick a file, tap, choose a job from a list per number, save all at the end.
- Mockup shown: in the photo viewer, tap the spot, pick the job, saved. Several spots per photo. Later the AI's spots show dashed until a person accepts them. Nothing is built.
- Data on 2026-12-23: 4,545 different photos on records, about 3,600 attached to fixes, 353 used for more than one job. No record says where in the photo the defect is, so pins must come before any training.
- Suggested: no training at first. Try a ready model on Workers AI (`@cf/google/gemma-4-26b-a4b-it`, or `@cf/moondream/moondream3.1-9B-A2B`, which has point/detect) on about 100 sorted photos and compare with what people recorded. Estimate about 32 neurons a photo, so about 300 photos a day inside the free 10,000. Accuracy is not measured. Gemini's free tier may use the photos to improve Google products, so do not send customers' rooms there.

- **Quicker room check from walk photos** (owner 2026-12-23): shipped 2026-12-24, see [photo-inbox](photo-inbox.md).

## ชื่องานซ้ำหลายหมวดในเว็บช่าง (สร้างแล้ว 26 ธ.ค. 2026 แบบ B ตาราง ดู [crew-app](crew-app.md) หัวข้อ "One job in several places" · ผลประตูชั้น 8 แก้แล้ว 16 ห้อง 28 ธ.ค. เหลือ 829 833 842 808)
- เจ้าของ: "เหมือนมีช่างกรอกผิด … ประตูห้องน้ำห้องนอน ช่วงลงข้อเดียวไม่ได้ลงแยกกัน … ให้มันเป็นรายการเดียวไม่แยกห้องค่อยแสดงห้องเอา" แล้ว "ลองออกแบบ"
- สาเหตุ: หน้าเลือกงานมี "ประตู" 3 ข้อ (ห้องน้ำ `cbt3`, ห้องนอน `clv4`, ห้องทำงาน `cmxhv25qlqtst`) ช่างกดอันแรกแล้วลงรวมในบันทึก ชื่อซ้ำแบบนี้มีอีก: งานสี ผนัง ปลั๊ก/สวิตช์ หน้าต่าง ฝ้า แอร์ ยาแนว กระเบื้อง แสงสว่าง ฟลอร์เดรน
- ชั้น 8 ทั้ง 20 ห้องลงแต่ `cbt3` ข้อ `clv4` ว่าง: บันทึกบอกเสร็จทั้งสองบาน 810 811 818 819 828 829 830 836 839 841 · บอกว่าห้องนอนเสร็จ เหลือห้องน้ำ แต่ขึ้นเป็นติดปัญหา 812 813 816 831 833 834 840 842 · ห้องน้ำเสร็จ เหลือห้องนอน แต่ขึ้นเป็นติดปัญหา 814 · 808 เสร็จ ไม่มีข้อความ ให้คนดูรูป · **28 ธ.ค. เจ้าของสั่ง "แก้ 16 ห้องเลย" แก้แล้ว:** 9 ห้องห้องนอน=เสร็จ · 812 813 816 831 834 840 ห้องนอน=เสร็จ ห้องน้ำ=ยังไม่ติดตั้ง · 814 ห้องน้ำ=เสร็จ ห้องนอน=ยังไม่ติดตั้ง · 7 ห้องหลังหัวบันทึกช่างเปลี่ยนจากแจ้งปัญหาเป็นสถานะจริง ข้อความและรูปเดิม · audit who = `ae (Claude: ประตูชั้น 8 ตามบันทึกช่าง)` 23 แถว (r2 16, issues 7) · ยังไม่แก้ 829 833 842 (2 นอน ต้องถามช่าง) และ 808 (ต้องดูรูป) · `clv4` อยู่หมวดห้องนอนเพราะ `settings/groups.move` แม้ในตัวรายการเขียน `gliving`
- แบบ: A แถวแยกตามที่ มีแท็บ · B ห้องละแถว เห็นทุกที่ ลงครบในหน้าเดียว (แนะนำ) · ทั้งสองแบบ `jobIds` หางานจากชื่อแทนรหัส ข้อมูลยังเก็บแยกข้อเหมือนเดิม CS ไม่เปลี่ยน
- เจ้าของ: "b ได้แต่ถ้ามันยาวกว่านั้นหละ 3นอน ไรพวกนี้" · ยาวสุดจริงคือ แสงสว่าง 10 ที่ (V-2B-B), 3 นอน 8-9 ที่, 1B-A 4 ที่ · ฉบับใหม่: ที่ละแถว 54 px ปุ่มสถานะเป็นไอคอน 4 ช่อง หัวตารางบอกชื่อ, ช่องบันทึก/รูปติดขอบล่างของที่แตะล่าสุด, รายชื่อห้องบอกเฉพาะที่ยังไม่เสร็จ ที่เสร็จรวมเป็นเลข · 10 ที่พอดีจอ 390x844 ไม่ต้องเลื่อน
- เจ้าของถาม "แล้วเวลาลงบันทึกหละ กับลงรูป" → ส่งภาพ 4 จังหวะ: แตะสถานะหรือชื่อที่ = ช่องล่างเป็นของที่นั้น · แป้นพิมพ์ขึ้น รายการเลื่อนให้แถวที่ลงยังเห็น · รูปขึ้นในช่องก่อนบันทึก · บันทึกแล้วแถวขึ้นจำนวนรูป ประวัติรวมทุกที่และบอกชื่อที่ · ร่างของแต่ละที่แยกกัน (`DR` ตามรหัสรายการ) แตะที่อื่นไม่หาย
