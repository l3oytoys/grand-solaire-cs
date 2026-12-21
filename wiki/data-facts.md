# Live data facts

[แบบทดลองทั้งโครงการ](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ใช้ผลจาก D1 ณ 03:37 น. 2,528 ห้อง 64 ชั้น 29 ไทป์และ 4 ห้องรอไทป์ รวม 137,266 จุด เสนอ 4 ผลหลัก แยก gs-crew เฉพาะทีมตัวอย่าง อัปเดตเฉพาะเครื่อง ผ่าน Chromium ยังไม่ deploy รอเจ้าของเลือกแบบ ตรวจใบแจ้งแก้ที่ไม่ตรงสถานะรายจุดและลองเดินงานจริงก่อนเชื่อมระบบ

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

**Historical counts**
- 2,541 units shown: 2,479 from units.json minus `gone`, plus `units_extra`.
- 2,184 issues.
- Main door item `cmxk6c7yb82n` was set to done in every unit where it was unchecked. 2,541 units in total; 1 had already been checked by hand and was left as it was.
- Bedroom tile item `cmxm8szvtbdt` (`กระเบื้อง` / `Tiles`, trade `ti`) was added to group `ห้องนอน` (`gmxfrwtwx`) in `items_extra` + `settings/groups` (`iord.gmxfrwtwx`) on 2026-12-13, and marked `"1"` in `r2` on the 53 human-bedroom-checked units (including bedroom 2 of `u216`; excluding Excel-seed-only and bulk-main-door-only units).

**Floor numbering**
- App floor numbers follow the sales Excel. The construction PDF "แปลนพื้น 1-59" numbers floors differently:
  - PDF 1–3 = app 5–7
  - PDF 4–31 = app 8–35
  - PDF 32–39 = app 36–43
  - PDF 40+ = app 45+
  - There is no app floor 44.
- PDF unit types were applied to app floors 1–4 and 8–64.

**Floor 4 uses NEW room numbers** (boxed numbers on the PDF, clockwise, -S and combined rooms counted as one: 50 old rooms → 53).
- 401–433: old 1–33.
- 434: S-C (old 33-S).
- 435–443: old 34–42.
- 444: S-B. 445: S-A.
- 446–453: old 43–50.

**Other floors**
- Floors 5–35 keep the OLD numbers plus x33-S/x42-S/x43-S.
- On floor 10, inspector kae logged 49 defects under **1053**, which looks like the site's new number for old 1050.
  - 1051–1053 got types 1B-A / 1B-AA / 1B-BB.
- Still without a type (not in the PDF): 221–231, 347–353.
