# Grand Solaire CS

เว็บของทีม CS โครงการ Grand Solaire: ตรวจห้อง · ส่งงานช่าง/ผู้รับเหมา · ห้องพร้อม · ลูกค้าเข้าตรวจ · ส่งมอบ

Live: https://cs.aehome.workers.dev

## โครงสร้าง
- `public/index.html` – หน้าเว็บทั้งหมด (ไฟล์เดียว)
- `public/units.json` – รายชื่อห้องตั้งต้นจากไฟล์ GS_CS.xlsx (ไม่มีชื่อลูกค้า เบอร์โทร อีเมล หรือราคา)
  รูปแบบแถว: `[ห้อง, ชั้น, วิว, แบบห้อง, สถานะขาย, ทีม, cs, ผล 29 รายการ, CS ตรวจแล้ว, วันที่ตรวจ, แถวใน DATA, วันจอง, เซล, วันทำสัญญา, ตร.ม., เฟอร์นิเจอร์ (1BR/2BR/3BR/NO), priority (1/0), โควตา (FR/THAI)]`
- `src/index.js` – Cloudflare Worker (router)
- `functions/api/*` – API: sync, doc (บันทึก/แก้/ลบ), upload (รูปไป Telegram หรือ R2), blob (อ่านรูป), audit (ประวัติ)
- `schema.sql` – ตาราง D1 (`docs` ข้อมูล, `audit` ประวัติทุกการแก้ไข แบบเพิ่มอย่างเดียว)

## ข้อมูลที่เก็บเป็นหลักฐาน
- คอลเลกชัน `cs_log` (ขั้นตอน CS) บันทึกแล้วแก้/ลบไม่ได้ (server ตอบ 409)
- ทุกการบันทึก/แก้ไข/ลบ ถูกเพิ่มลงตาราง `audit` พร้อมเวลา ดาวน์โหลดได้จากปุ่ม 📊 Excel → ประวัติทั้งหมด

## ตั้งค่า / deploy
```bash
npm install
npm run db:init          # สร้างตาราง (รันซ้ำได้)
npm run plans:upload     # อัปโหลดแปลนห้อง static/plans/*.webp ไป R2 (ทำเมื่อเพิ่ม/แก้แปลน)
npx wrangler secret put TG_BOT_TOKEN   # token บอท Telegram สำหรับเก็บรูป (ไม่ใส่ = เก็บใน R2)
npm run deploy
```
ทดสอบในเครื่อง:
```bash
npm run db:init:local
npm run plans:upload -- --local
npm run dev              # เปิด http://localhost:8787
```

## กู้คืนข้อมูล
- **D1 Time Travel** ย้อนฐานข้อมูลกลับไปเวลาใดก็ได้ในช่วง 7 วันล่าสุด (แผนฟรี) หรือ 30 วัน (แผนเสียเงิน):
  ```bash
  npx wrangler d1 time-travel info gs-room-ready                              # ดู bookmark ปัจจุบัน
  npx wrangler d1 time-travel restore gs-room-ready --timestamp=2026-12-09T08:00:00+07:00
  ```
  การ restore เขียนทับทั้งฐานข้อมูล ข้อมูลที่บันทึกหลังเวลานั้นจะหาย ให้ดาวน์โหลด 📊 Excel → ประวัติทั้งหมด เก็บไว้ก่อนทุกครั้ง
- **เก่ากว่านั้น** ใช้ไฟล์ 📊 Excel → ประวัติทั้งหมด ที่ดาวน์โหลดเก็บไว้ (ตาราง `audit` มีข้อมูลทุกเวอร์ชันของทุกเรคคอร์ด) ควรดาวน์โหลดเก็บสัปดาห์ละครั้ง
- **รูป** อยู่ใน Telegram หรือ R2 ไม่ได้อยู่ใน D1 การ restore ฐานข้อมูลไม่กระทบรูป
