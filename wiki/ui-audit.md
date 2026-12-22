# UI/UX audit, 2026-12-22 (CS + crew web)

Owner: "วิเคราะห์ UI UX design project นี้ มีอะไรจะต้องแก้ไข ลองตรวจงานดูด้วย" and "สำหรับหน้าเดิม cs อาจจะต้องแก้ หน้า แผนผังใหม่ ให้ใช้งานง่ายกว่านี้".
Method: test data, Chromium, phone 390 light/dark and desktop light; contrast, text size, tap size, clipping measured on 9 CS screens and 14 crew screens. Not covered: login, photo sorting, LINE LIFF, real phones. Nothing below is fixed yet; the owner picks first.

1. CS รายการ (desktop overlap confirmed live): on desktop the คัดรูป button covers the สรุป tab (a click there opens photo sorting); on phones the item picker overlaps the floor picker.
2. CS floor map: phone cells are 12 px high, no room numbers, up to five marks per cell. Mockups A (floor strip/list + room cards) and B (floor rows that open) sent; waiting for the pick.
3. CS phone header, accounts with a long name only (short names are fine live): the avatar shrinks to 4 px and the CS badge is cut.
4. Contrast below 4.5:1: crew "เหลือ N" yellow on white 2.1, crew "แก้ N" 3.74, crew not-installed text 2.9; CS dark "ต้องแก้ไข" white on orange 2.32; CS grey on beige 4.14.
5. Crew web: history room links are 21 px high, team ✕ is 30 px; desktop uses only the middle column.
6. CS has emoji buttons with no words in the room header, and 9-11 px text on the dashboard.
