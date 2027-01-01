# Crew web: replaced screens and old release reports

> History only, moved out of [crew-app](crew-app.md) on 2026-12-29 word for word. Do not act on it: many names here are no longer in the code.


23 ธ.ค. 2026 ตรวจยืนยัน [บั๊ก 16 กลุ่ม](crew-bug-review.md) ซ้ำที่ 4468387 แล้ว งานแก้เดิม dc1bfcd และ 2994007 ขึ้นจริงตั้งแต่ 0b402829 ชุด crew bug review ใน tests/backend.mjs ผ่านด้วย Chromium และ D1 จำลอง รุ่นที่ตรวจบน Cloudflare f53d0bd6-c15c-44f2-88db-2e8ff697536e รับทราฟฟิก 100% เว็บช่างและ LIFF ตรงกับ HTML ที่ประกอบจากต้นฉบับ รหัสหน้า CS ตรงกัน gmji1se0ei ฐานจริงตรวจแบบอ่านอย่างเดียว ใบเปิดที่ผูกจุดตรวจ 3,900 ใบตรงกับ x ทุกใบ รวมของช่าง 48 จุด 43 ห้อง ไม่มีใบช่างเปิดซ้ำ ข้อความด้านล่างที่บอกว่ายังไม่ได้แก้เป็นรายงานเก่า รอบนี้ตรวจซ้ำเฉพาะชุด 16 กลุ่ม ไม่ได้แก้แอปหรือ deploy ซ้ำ ยังไม่ได้ทดสอบบน LINE ใน iPhone จริง

22 ธ.ค. 2026 [ผลตรวจบั๊ก 16 กลุ่ม](crew-bug-review.md) จาก Chromium, D1 ชั่วคราวและ Node รวม 10 สคริปต์ เริ่มแก้เรื่องข้อมูลปนห้องระหว่างอัปโหลดใน LINE คิวออฟไลน์ข้ามบัญชีและคิวหายเมื่อได้ 409 การปิดงานแก้ใหม่จากการเลือกหลายห้อง และการถอนบันทึกเก่าที่ย้อนงานคนอื่น ตรวจฐานจริงเฉพาะยอดรวมแบบอ่านอย่างเดียว งานช่างเปิด 48 จุดตรงเช็กลิสต์ ไม่มีใบช่างเปิดซ้ำ พบงานอื่น 1 จุดมีใบเปิดคู่กับยังไม่ติดตั้ง ยังไม่ยืนยันสาเหตุ งานรอบนี้ตรวจและบันทึกเท่านั้น ไม่มีการแก้แอป ข้อมูลจริง หรือ deploy

22 ธ.ค. 2026 เผยแพร่จริงแล้ว โค้ด 15ffdbf บน claude/festive-gates-l6jzie รุ่น Cloudflare cs 7d12fd9e-855e-4d20-a393-0ae24385cf84 (100%, build edwlo1dd7c) ครอบคลุม CS, LINE และ gs-crew ผ่านตัวส่งต่อเดิม ตรวจ URL ปกติซ้ำหลังปล่อยพบหน้าใหม่ทั้งสองช่องทาง /api/people ตอบ 401 เมื่อไม่เข้าระบบ ผลทดสอบผ่าน lint:xss, telegram, smoke, backend, frontend และ tests/crew-fixes.mjs ใน Chromium ใช้ฟอนต์โครงการแทน CDN ในการทดสอบหน้าจอ รอแผงเปิดก่อนแตะแยกรูปและเลื่อนประวัติ LINE เข้าจอก่อนกดค้าง ตรวจ D1 หลังปล่อย 48 จุด 43 ห้องตรงกับ x ทั้งหมด รวม 18 จุดเดิมที่เสร็จและงานตู้อ่าง 6 จุดที่อนุมัติเพิ่ม ไม่มีการทดสอบเขียนข้อมูลบนระบบจริงนอกการแก้ที่บันทึกไว้ ไม่ต้องรัน SQL ซ้ำ งานถัดไปหากมีปัญหาให้ตรวจบน LINE ในเครื่องจริงและดูประวัติรายห้อง

22 ธ.ค. 2026 เพิ่มดัชนี audit_room_key ใน schema.sql และ D1 สำหรับประวัติรายห้อง คู่กับ audit_id เดิม เทียบข้อมูล 3 ห้องก่อนและหลังเพิ่มดัชนีได้ผลตรงกันทุกแถว การอ่านลดจาก 31,541 แถวต่อครั้งเป็น 21–253 แถว เวลาฝั่ง D1 ราว 33–46 ms เหลือ 0.5–4 ms เฉพาะตัวอย่างนี้ ตรวจใบงานเปิดจากช่างได้ 48/48 ในหน้าแรกของแต่ละห้อง จากเดิม 7/48 ใน 300 รายการรวม ยังรอผลทดสอบก่อนปล่อยเว็บ

22 ธ.ค. 2026 เจ้าของยืนยันให้เปิดต้องแก้ไขเพิ่มทั้ง 6 จุด คงหมวดตู้อ่างเดิม ดำเนินการบน D1 แล้วด้วย migrations/2026-12-22-vanity-six.sql ตรวจจำลองซ้ำสองครั้งและเทียบข้อมูลจริงหลังแก้ครบ 420 เอกสาร คงรูป 27 รูป ข้อความเดิม ผู้แจ้ง และเวลา รวมงานแก้ที่ช่างแจ้ง 48 จุด 43 ห้อง ตรงกับสถานะ x ทุกจุด ไม่มีแจ้งปัญหาตกหล่น ห้ามรัน SQL ซ้ำ ทดสอบกดค้างใน LINE ผ่านเมื่อเลื่อนบันทึกมาอยู่ในจอก่อนแตะ รอชุดทดสอบหน้าจอทั้งหมดก่อนเผยแพร่

22 ธ.ค. 2026 รวมโค้ดถึง 2cf3f7c แล้ว คงหน้าลงงานช่างและรายงานพิมพ์ใหม่ไว้ เพิ่มประวัติรายห้อง CS และค้นบันทึกในเว็บช่าง รูปบัญชีและคนลงงาน 15 นาทีล่าสุด เปิดงานแก้อัตโนมัติเมื่อช่างกดติดปัญหา รวมจุดที่เสร็จแล้ว แยกยังไม่ติดตั้งและจดโน้ตออกจากปัญหา ชุดทดสอบ tests/crew-fixes.mjs ผ่านใน Chromium ด้วยบัญชีจำลองทั้งสามช่องทาง เพิ่มตาราง profile_photos บน D1 แล้ว migrations/2026-12-22-line-followup.sql เปิดงานกระจกแตกและเปลี่ยนประกอบตู้ 3 รายการเป็นกำลังติดตั้ง ตรวจย้อนหลังได้ใบงานเปิด 42 จุด 37 ห้อง ตรงกับ x ทุกจุด ยังไม่ deploy รอบนี้ รอทดสอบครบ

22 ธ.ค. 2026 แก้ขอบเขตการย้าย LINE แล้วใน D1 จริง หลัง line-done คืนงานนอกอ่างด้วย restore-non-basin ครบ 106 บันทึกและ 64 ห้อง แล้ว restore-slope คืน 6 ปัญหาที่ลงผิดหมวดใต้ตู้อ่าง รวมข้อความไม่สโลปและไม่ค่อยสโลป 18 บันทึก เจ้าของยืนยันตีกลับทั้ง 7 จุดที่กดเสร็จตามหลังด้วย migrations/2026-12-22-crew-fixes.sql ใช้บันทึกเดิมล่าสุดต่อจุดเป็นใบงาน open พร้อม crewFix และตั้ง r2.e เป็น x จาก 45 รายงาน เหลือ 41 จุด 36 ห้อง เคยเสร็จ 18 รอติดตั้ง 3 ยังไม่ตรวจ 20 ทดสอบ SQL ซ้ำใน SQLite เทียบฐานจริงครบ 440 แถว ห้ามรันการย้ายที่ทำแล้วซ้ำ งานต่อคือแยกยังไม่ติดตั้งออกจากปัญหา เปิดใบงานอัตโนมัติ ตรวจประวัติและเพิ่มรูปบัญชี ยังไม่ deploy โค้ดรอบนี้

[ทดลอง gs-crew และ CS แยกเว็บ](../prototypes/studio/README.md) · 22 ธ.ค. 2026 เจ้าของยืนยันว่าเป็นคนละทีม ใช้ public/crew.html เป็นฐานช่าง แยกทางเข้าและชุดข้อมูล ผ่าน Chromium แบบจำลองทั้งชั้น ทีละห้อง ย้อนผล ตรวจทีละจุด และเทียบห้องบนคอม ยังไม่ deploy รอเลือกแบบและยืนยันวิธีบันทึกประกอบไว้แล้วก่อนทดสอบกับบัญชีจริง

- (Until 2026-12-22; now crew web → menu → จัดการช่าง.) CS admins use the account menu → ทีมช่าง → บัญชีเว็บช่าง. Enter an ID, display name and team, use a generated or chosen temporary password, then copy the one-time login message and **share privately**. Only the public link belongs on a poster. The same sheet can reset a password. The prior sessions stop working. Removing the web member in ทีมช่าง disables access. Never store passwords in the wiki or audit.
- CS `crewAdmSheet(tab)`: tabs `data-crtab` p people (search `#crQ`, cards `[data-cred]`, `#wcManage`), t teams and items (`data-crai/crdi/crtr`, who sees each team), w waiting (`data-crtm` sets `tm,tms,ro:[]`, `data-crok`, `data-crdel`, `#crTg`). Scroll is kept on re-render. `crewEdit(id)`: name, role seg, floors all/ranges (selects from the building's floors), `#crAll`, per team ไม่แสดง/ดูได้/ทำงานนี้ (`data-crac`), `#crAdm`; nothing saved until บันทึก (ทีมงาน needs one ทำงานนี้; ranges must run upward).
## Prototype and next decisions (2026-12-20)

Start with [the handoff](handoff.md) and [the local demo](../prototypes/crew-preview/README.md). The demo moves between trades and allows an optional note. The earlier move flow was removed in bca5877. The local prototype is separate. See the [21 Dec review](crew-gap-review.md) for issues to retest on the rebuild.

## /crew look B (Easy) (2026-12-20), replaced 2026-12-21
Replaced by the rebuild below. Owner picked B. Only `public/crew.html` changed (LIFF keeps its look): cream/gold colours, light and dark variables, fonts DM Sans + IBM Plex Sans Thai served at `/fonts/*.woff2` (src/index.js `fonts`, wrangler rule `**/*.woff2` → Data; licences in `public/fonts/OFL.txt`). Home adds `webOverview()`:
- Four cards count rooms by `stGroup` (uSt with partial "p" counted as "w"): งานแก้ x, ยังไม่ติดตั้ง w, ยังไม่ลงงาน g, เสร็จแล้ว 1.
- งานแก้ opens the repairs tab. The others toggle `homeSt`: floor tiles then show that status per floor and dim floors with none. A floor opened from home starts on the matching floor filter (1 → ok, w/g → todo, none → all).
- "งานแก้รายชั้น": top 5 floors by rooms to fix; a row opens that floor filtered to ต้องแก้.
- Logo: the real `/gs-logo.png` on a dark rounded tile (owner asked to use our asset, not the drawn icon).
- Print shipped on 21 Dec. See below.

- **Who sees them:** `UI2()` is true for crew members with `adm`; they can go back with menu → "กลับหน้าเดิม" (`localStorage gsCrewUI=old`). Everyone else keeps the old screens untouched. Widen to all by changing `UI2()` once the owner says so.
- **Tabs:** สรุป (`sum2`) · ผังชั้น (`floor2`) · งานแก้ (`fix2`). The room is `room2` (sheet kind `room`, so `openRoom` hands over to it and every old caller, the queue and live pulls keep working); one job is `job2`; ติดปัญหา is `prob2`.
- **One tap เสร็จ:** `jdone` sets `FORM` and calls the same `send()` (no text box, no button: `send` reads them optionally). "เสร็จ + รูป/บันทึก" still opens the old form.
- **Many at once (`bulkDone(pairs,v,t,ph,files)`):** in a room, "เลือกทั้งโซน" picks the open jobs of an area (`SEL2`; a chip tap adds or removes one); on the floor, one job across rooms (`MS2`). Both bars offer ยกเลิก / ยังไม่ติดตั้ง N / เสร็จ N. Jobs to fix (`x`) and done jobs are never picked. Owner 2026-12-21 replaced "เสร็จทั้งโซน".
- **ลงบันทึก / เพิ่มรูป (owner 2026-12-21 "ถ้ากดเพิ่มรูปไปมันส่งว่าเสร็จ"):** a job that is ยังไม่ติดตั้ง or ต้องแก้ไข has its own button (`jnote`, prob2 with `note`): text or photos are required, saved as `v:'p'`, the status stays as it is. The old "เสร็จ + รูป/บันทึก" is now "เสร็จ พร้อมรูป" so it reads as done.
## ลงผลตรงผังชั้น · 21 ธ.ค. 2026 · รอทดลองก่อนเปิดใช้

โค้ดจริงใน public/crew.html และ functions/api/crew.js ยังไม่ได้ deploy เปิด ผังชั้น → งานเดียว → เลือกรายการ เมื่อมีสิทธิ์เขียนจะเห็น rapidGrid แสดงงานเดียวทุกตำแหน่งตามแบบ แยกยอดห้องและจุด เลขห้องเปิดรายละเอียด ปุ่มกล้องเข้าแบบบันทึกธรรมดา (v=n) ที่ไม่เปลี่ยนผล แล้วกลับผังเดิม งานแก้ต้องเปิดดูทีละจุด หน้าดูอย่างเดียวและการเลือกหลายห้องยังใช้แบบเดิม

- (แทนที่แล้วด้วย "One job's drawer" 2026-12-22) แตะเสร็จเก็บลงคิว IndexedDB เดิมด้วย cid และ quick=true รอ 5 วินาทีให้ย้อนกลับก่อนส่ง ขณะไม่มีสัญญาณยังยกเลิกได้ในผัง ถ้าปิดเว็บต้องกลับมาเปิดจึงส่งต่อได้ ยอดเสร็จขึ้นเมื่อเซิร์ฟเวอร์ตอบสำเร็จ
- Endpoint set ตอบ 412 เมื่อมีใบ open/fixed หรือสถานะเปลี่ยนเป็นแก้/เสร็จ ตรวจสถานะซ้ำใน setR2 ตอน retry และไม่เรียกปิดใบงานจากทางลัด ส่วนการปิดงานโดยตั้งใจผ่านรายละเอียดใช้เส้นทางปกติ ตรวจใบและแก้สถานะเป็นคำสั่งแยกกัน ต้องทดสอบสองคนลงพร้อมกันเพิ่มเติม
- tests/backend.mjs ชุด browser crew ตรวจเปิดใบค้าง บันทึกจุดยังไม่ตรวจ ย้อนก่อนส่ง ตัดเน็ตแล้วกลับมาส่งผ่าน Worker/D1 จำลอง แยกไฟล์ GS-Fast.html สำหรับให้เจ้าของลองโดยใช้ UI จริงกับข้อมูลสังเคราะห์ 53 ห้อง ไม่เชื่อมฐานจริงและไม่มีการส่งให้ทีม
- ขอบเขตรอบนี้ยังไม่มีสถานะประกอบไว้แยกเฉพาะช่าง การเปลี่ยนทีมในใบงาน หรือหน้า CS ใหม่ ก่อนเปิดจริงรัน npm test ซ้ำจากรุ่นที่จะปล่อยและทดสอบมือถือหน้างาน

  - 2026-12-22 one-job floor (owner "too much note and its only done btn"): `rapidGrid` has no hint, no second title and no จด/รูป row. Each open point shows its status, "✓ เสร็จ" (one tap, 5 s undo) and "⋯" → `fastMore(k,i)`: กำลังติดตั้ง, ยังไม่ติดตั้ง (unchecked only), ติดปัญหา, ลงบันทึก/เพิ่มรูป, history. FORM.rapid saves, back, ✕ and กลับ all return to the same list. `.fastTitle` stays on the top row: `qBar()` puts the pending count there.
- 2026-12-22 **one-job floor is a list** (owner picked LIST 5; the two-column boxes with a เสร็จ button are gone: "มันทำให้คนเผลอกด เสร็จกันหมด"). A row (`rapidRow`) shows the room, its status (`rowSt`), photos and the last save. A tap opens it in place (`ROPEN`, `rowToggle`): ยังไม่ติดตั้ง, กำลังติดตั้ง, ติดปัญหา, เสร็จ in equal size, then บันทึก / เพิ่มรูป and ประวัติ.
  - (Superseded by "One job's drawer", 2026-12-22) The three one-tap statuses go through `quickSet` and wait 5 s on the phone; `unBar` shows the newest with ย้อนกลับ, older ones keep ย้อน on their row. ติดปัญหา asks for the reason.
  - `rowSt` adds `p` (ติดปัญหา): still not installed, and our newest status note is a problem other than "ยังไม่ติดตั้ง". CS data does not change.
  - A done room changes only through the note that made it done (`rowFix`), after a confirm. Without the right to that note the row says who can change it. A room to fix opens the job sheet, as before.
  - Filter chips `RF2`; เลือกหลายห้อง is unchanged. Floor strip and chips fade at the side with more (`edgeFade`); the CS floor picker `.mfs` does too.
  - Desktop still shows this list. PC A (three columns, floors left, status panel right) and PC B (board by status) were sent; waiting for the pick.

ตรวจซ้ำหลายแท็บด้วย Chromium จำลอง 320×620 เปิดแท็บสองระหว่างรอส่ง แล้วยกเลิกจากแท็บแรก เมื่อผ่าน 5 วินาทีไม่มีการส่งจากทั้งสองแท็บ และแท็บใหม่เลื่อนกลับห้อง 1037 ได้ claimQuick ใช้ธุรกรรม IndexedDB ก่อนยกเลิกหรือส่ง เมื่อเคยเริ่มส่งแล้วจะไม่ให้ลบคิวแทนการย้อนผลจริง หากอีกแท็บขาดการเชื่อมต่อให้รอ lease 30 วินาทีและรอบ retry ถัดไป ก่อนเปิดจริงควรตรวจเพิ่มกรณี Worker หยุดระหว่างเขียน r2 กับ issues ซึ่งยังเขียนแยกกันตาม API เดิม
