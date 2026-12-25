# Project wiki: Grand Solaire CS (read this first)

22 ธ.ค. 2026 เพิ่มกำลังติดตั้งใน LINE LIFF โดยใช้ผลรายจุด g เดิมของ API ช่าง ฐานจริงปรับหัวบันทึกแจ้งปัญหาที่ระบุว่าประกอบตู้เรียบร้อย 55 รายการใน 55 ห้องด้วย migrations/2026-12-22-crew-assembly.sql ตรวจจำนวนใน audit แล้ว คงข้อความ รูป ผู้เขียน เวลา และผลตรวจ CS ตามเดิม เวลาดูงานปัจจุบันให้ยึดบันทึกสถานะล่าสุดของจุดนั้นและผลตรวจห้อง

ต้นแบบผังชั้นช่างหน้าเดียวอยู่ใน [prototypes/atlas](../prototypes/atlas/README.md) เปิด gs-crew-simple.html เลือกชั้นและงาน กางแถวห้องเพื่อดูและแก้ทีละจุด เก็บสรุป ประวัติ และเลือกหลายห้องไว้ในเครื่องมือ ใช้ข้อมูลสำเนาของทีมและบันทึกผลในเครื่อง รอเจ้าของลองบนมือถือก่อนนำขึ้นเว็บจริง

[ต้นแบบ CS และ gs-crew รอบเลือกชั้นแล้วเห็นห้อง](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับการชี้ กด เลือก และใช้คีย์บอร์ดทั้งสองธีม ช่างกรองงานยังไม่เสร็จและย้อนผลรายจุดได้ ทดสอบ Chromium ด้วย check.cjs, panels.cjs และ hover.cjs ใน prototypes/atlas ใช้สำเนาเดิม 03:37 น. บันทึกในเครื่องเท่านั้น ยังไม่ deploy รอเจ้าของลองบนมือถือจริงก่อนนำไปใช้

[Light และ Dark แยกตามแอป](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 เปิดตามเครื่องครั้งแรก สลับจากหัวเว็บได้ทั้ง CS และ gs-crew จำค่าแยกในเครื่อง ปรับสีปุ่ม พื้นแผง ภาพ และตาราง ทดสอบ Chromium ผ่าน ยังไม่ deploy รอประเมินบนมือถือจริงและให้เจ้าของเลือกแบบ

[สีตามเว็บ Grand Solaire](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับต้นแบบ CS และ gs-crew ตาม CSS ของ www.grandsolaire.com ใช้ทอง #A8885B ชาร์โคล #222222 ขาว #FFFFFF แยกสีสถานะงาน ตรวจสีปุ่ม พื้นแผง และเมนูที่เรนเดอร์ใน Chromium แล้ว รอดูบนมือถือจริงและให้เจ้าของเลือกแบบ ยังไม่ deploy

[ปรับหน้าต่างและการเคลื่อนไหว](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 แก้พื้นดำในตัวอย่าง CS ห้อง 1002 เพิ่มไอคอนพื้นที่ ลากแผง ปัดภาพเปลี่ยนห้อง ปรับความชัดใน gs-crew ทั้งสองโหมด ทดสอบใน Chromium แล้ว รอเจ้าของดูแบบและลองบนมือถือจริง ยังไม่ deploy

[แบบทดลองทั้งโครงการ](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ใช้ผลจาก D1 ณ 03:37 น. 2,528 ห้อง 64 ชั้น 29 ไทป์และ 4 ห้องรอไทป์ รวม 137,266 จุด เสนอ 4 ผลหลัก แยก gs-crew เฉพาะทีมตัวอย่าง อัปเดตเฉพาะเครื่อง ผ่าน Chromium ยังไม่ deploy รอเจ้าของเลือกแบบ ตรวจใบแจ้งแก้ที่ไม่ตรงสถานะรายจุดและลองเดินงานจริงก่อนเชื่อมระบบ

[ทดลอง gs-crew และ CS แยกเว็บ](../prototypes/studio/README.md) · 22 ธ.ค. 2026 เจ้าของยืนยันว่าเป็นคนละทีม ใช้ public/crew.html เป็นฐานช่าง แยกทางเข้าและชุดข้อมูล ผ่าน Chromium แบบจำลองทั้งชั้น ทีละห้อง ย้อนผล ตรวจทีละจุด และเทียบห้องบนคอม ยังไม่ deploy รอเลือกแบบและยืนยันวิธีบันทึกประกอบไว้แล้วก่อนทดสอบกับบัญชีจริง

[แบบทดลอง CS และช่าง](../prototypes/site/README.md) เทียบหลายวิธีจากจุดติดขัด ทดลองตรวจ 5 จุดจากหน้าห้อง 10 → 5 แตะ ดูขอบเขตการวัดใน README ข้อมูลจำลอง ไม่ deploy และไม่เปลี่ยนสิทธิ์จริง

**ล่าสุด** [ลงผลตรงผังชั้น](crew-app.md) เริ่มทำในเว็บช่างจริงแล้ว ยังไม่ deploy ลองเลือกงานเดียว แตะเสร็จ ย้อนภายใน 5 วินาที และจดหรือแนบรูปแล้วกลับผัง ผลทดสอบดูท้าย [log](log.md)

[จำลองชั้น 10](../prototypes/shift/README.md) ทดลองตามแผนด้วย 241 เหตุการณ์ในเครื่อง ทดสอบ 10 ห้อง 10 แตะหลังเลือกงานแล้ว รอทดสอบคนจริง ไม่ได้แก้ CS หรือ /crew

**ล่าสุด** [แผนมือถือจากบันทึกช่าง](mobile-work-plan.md) ทำต้นแบบจำลองแล้ว ข้อ 1–3 ในผลตรวจรุ่นเก่าแก้ใน 6970ae4 แล้วตาม [log](log.md) หน้าใหม่เปิดทุกคนใน 1edd03a ข้อความรุ่นก่อนด้านล่างเป็นประวัติ

[ผลตรวจหน้างาน 21 ธ.ค.](field-review.md) มีกรณีเลือกเกินตัวกรอง บันทึกถูกนับเป็นปัญหา และผลเทียบขอบเขตทีมกับ D1 อ่านก่อนทำหน้าติดตั้งต่อ ยังไม่ได้แก้ระบบจริง

**เริ่มงานต่อที่ [บันทึกส่งต่องาน](handoff.md)** ดูสถานะระบบจริง ต้นแบบ ผลทดสอบ และคำถามที่ยังรอเจ้าของงาน อัปเดตหน้านี้ร่วมกับ [ประวัติงาน](log.md) เมื่อจบแต่ละช่วงงาน

An LLM-maintained wiki: the project's knowledge as small pages, so work stays correct after a context reset or
compaction. Code is the truth: when a page and the code disagree, trust the code and fix the page.

Rules that always apply (details in [owner](owner.md) and [ship](ship.md)):
- Reply to the owner **in Thai**, short and concrete.
- Ship = `npm test` gives exactly 4 PASS → commit → push → `wrangler deploy` from branch `claude/festive-gates-l6jzie` (never `main`). Pre-approved.
- Never write the owner's password or customer personal data anywhere.
- "ออกแบบให้ดูก่อน" / redesigns: mockups from the live app (inject only), phone + desktop, light + dark; wait for the pick.

| page | what it holds |
|---|---|
| [owner](owner.md) | how to work with the owner, their preferences and past choices |
| [ship](ship.md) | test, commit, deploy routine; starting a session |
| [code-map](code-map.md) | files, data model (D1 `docs` collections), app helpers |
| [traps](traps.md) | mistakes already made; read before editing `index.html` or tests |
| [ui-devices](ui-devices.md) | phone/tablet/desktop sheets, popups, scroll lock, category order |
| [photo-inbox](photo-inbox.md) | floor photo walk → AI room cut → room checking; R2 staging; AI cost |
| [photo-reading](photo-reading.md) | reading room photos without the API: steps, tool, saved knowledge |
| [crew-redesign](crew-redesign.md) | crew web redesign draft: pain points, causes, status words, flows; waiting for the owner's answers |
| [crew-app](crew-app.md) | contractor browser accounts, LINE LIFF, team assignments, NEW badge and office-v2 bot |
| [ui-audit](ui-audit.md) | UI/UX findings for CS and the crew web, what is fixed, CS map A parity list |
| [features](features.md) | what was built and why (history) |
| [data-facts](data-facts.md) | live data facts: floors, numbering, counts |
| [verify-live](verify-live.md) | checking on the live site with Playwright |
| [open-items](open-items.md) | decisions still open: ask the owner before building |
| [log](log.md) | dated change log |

Keeping it current: after every shipped change or owner decision, update the page it belongs to and add a line to
the log (the `wiki-keeper` agent in `.claude/agents/` does this and answers questions from the wiki).
