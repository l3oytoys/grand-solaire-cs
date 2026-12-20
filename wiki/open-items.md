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

## LINE contractor app (LIFF)

The 2026-12-20 decision adds a separate [browser front end](crew-app.md) with CS-issued contractor IDs alongside the existing LIFF interface. Earlier ideas about a shared interface or LIFF styling below are historical.
- Built 2026-12-16 (deployed 3d08734e; live `settings/crews` = team goi with `cmxg6kud6e2v` ตู้อ่าง), see [crew-app](crew-app.md). LIFF `2003699901-bsMFjuhv` set; office-v2 `flex_templates` row `fx_crew` (`#ติดตั้ง, #install, #ช่าง`) opens it. Next: the owner tries it with team goi.
- Two Telegram bots (owner 2026-12-19): the group bot keeps photos (`TG_BOT_TOKEN`, used by upload.js, thumb, tg.js, crewtg.js); the older bot outside the group (the owner named @gs_cs_bot) should send alerts such as join requests. Plan: a second secret (e.g. `TG_ALERT_TOKEN`) that crewtg.js uses for alerts and its own webhook, falling back to `TG_BOT_TOKEN`. The owner adds the token in the Cloudflare dashboard (never in chat).
- One shared app with a different look per role (owner 2026-12-19 "ต้องทำแอพเดียวแล้วใช้ร่วมกันเลย…หน้าตาของแต่ละคนแตกต่างกัน"; "ใน line liff น่าจะไม่เวิร์ค"): not decided.

- Contractor app restyle in the GPT design (mockup 2026-12-19, scratchpad only): owner said keep the current look for now ("เอาตามเดิมก่อน อันนี้แค่ถาม").

## Per-person rights (mockups 2026-12-20)
Owner asked for mockups ("ทำ mockup สิทธิ์"). Three rights per person: ดู (view), ลงงาน (save work), ย้ายงานแก้ (move a CS fix item to another team; photos and history move with it, a reason is required). Labels หัวหน้างาน / ทีมงาน show only to CS admins; a label pre-ticks rights (หัวหน้างาน = all 3, ทีมงาน = ดู + ลงงาน), then adjust per person. CS admin screen: A = rights pills under each member in the team cards, B = one "คนและสิทธิ์" table at the top grouped by label. Contractor app: move button on "ต้องแก้" items, team picker sheet, receiving team sees "ย้ายมาจาก"; view-only users get no save controls. Waiting for the pick (A or B, and whether the move flow is right).
