# Working with the owner

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

**Language and style**
- **Always reply in Thai**, even when the owner writes English.
- Keep replies short and concrete: what changed, what was checked, what to watch out for (owner 2026-12-29); the version id after a release.

**Owner and users**
- The owner is the site's CS lead. They test on an iPhone right away, often mid-task, and send short Thai messages.
- Live users are CS inspectors on site, around 50 items per room and 2,541 rooms. Every tap counts, and phone UX matters most.

**Deploying**
- Deploying tested changes is **pre-approved** ("yes always", 2026-12-10; confirmed 2026-12-29 with a lock: only code that had 4 PASS, only from the working branch, see [ship](ship.md)). Do not ask first. Do tell them what went live.
- **Ask first** for:
  - merging a PR;
  - anything that changes live data (then write audit rows);
  - product decisions that are still open (see [open-items](open-items.md)).

**Design requests**
- When the owner says "ออกแบบให้ดูก่อน" (show a design first):
  1. Make screenshots from the live app with CSS/HTML injected in the browser only, writing nothing.
  2. Show Light **and** Dark versions side by side.
  3. Wait for their pick before building.
- Their choices so far:
  - **Soft blue glow** ("ฟุ้ง") marks the last-opened item.
  - **Red count badges** go on buttons.
  - Keep things minimal. Don't put a background box around button groups, because it swallows the buttons.

**Never write these anywhere** (not in files, commits, or memory):
- the owner's password for the live admin account `ae`;
- any customer personal data.

If the owner gives you a password for a run, use it only through an env var: `P='…' python3 …`.

**Choices made 2026-12-13 … 12-15** (do not undo)
- Copying statuses from another room records them as if checked here: no "copied from" note or label.
- Whole-unit note: no quick-text suggestions.
- Room ZIP download: a small icon tucked beside the gallery's close button.
- Floor dropdowns show the floor's team (`flTm`).
- No daily Telegram summary. No moving all photos to R2; R2 only stages inbox photos until they are used.
- AI: read the unit number only; nothing extra per photo (save Cloudflare AI tokens).
- A new app version never reloads the page on its own: the yellow bar "มีเวอร์ชันใหม่ แตะเพื่ออัปเดต" (`verBar`) waits
  for a tap, "เผื่อคนกำลังทำอะไรอยู่" (2026-12-15).
- One screen per job: no old and new screens side by side (room photos: the viewer replaced the old triage sheet, 2026-12-15).
- New features go to admins first; the old screen must keep working for everyone else until the owner says to release.
  Admins can switch "ดูแบบผู้ใช้ทั่วไป" (menu → มุมมอง; `VU()`, localStorage `gsViewU`) to see what the team sees;
  it only hides UI (`ADM()` false), the server still treats them as admin.
- The owner uses Antigravity (another agent) on this same branch too: pull before work, expect their commits.

## หลักที่เจ้าของงานยืนยัน (ย้ายจาก handoff 25 ธ.ค. 2026)

- CS ดูความคืบหน้าตั้งแต่เริ่มติดตั้ง ตรวจตามเช็กลิสต์ เก็บงานแก้ ส่งมอบลูกค้า จนส่งทั้งตึกให้นิติฯ เป้าหมายนี้ยังต้องไล่ตรวจทีละส่วน
- คนเดินตรวจอยู่ในที่ร้อน ใช้มือถือมือเดียว ลดการจดซ้ำ แต่ต้องเห็นว่ายังไม่ได้ตรวจข้อไหน ช่างเข้าทำตามแผน ไม่ต้องกดรับพื้นที่หรือกำลังทำ ช่างส่งเสร็จถือว่าเสร็จ เจอปัญหาทีหลังจึงเปิดเฉพาะข้อนั้นกลับมา
- ใช้คำไทยหน้างาน แอดมินเห็นแค่สองกลุ่ม **หัวหน้างาน / ทีมงาน** และกำหนดรายคนว่าดูชั้นไหน ระบบไหน ลงผลหรือย้ายงานอะไรได้ หน้าช่างซ่อนชื่อกลุ่ม คนหนึ่งทำได้หลายระบบ
- เช่น ตรวจพบผนังมีปัญหา ลงเป็นงานปูน ต่อมาคนที่รู้หน้างานเห็นว่าเป็นงานสี ต้องเปลี่ยนผู้รับผิดชอบในใบเดิม เก็บรูป เลขงาน และประวัติ ไม่ต้องลบแล้วแจ้งซ้ำ
- 2026-12-31: a more premium look, picked A of A/B: soft shadows, moving marks, no ink-and-gold heads (B). It must stay as light as before.
