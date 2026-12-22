# UI on phone, tablet, desktop

ต้นแบบผังชั้นช่างหน้าเดียวอยู่ใน [prototypes/atlas](../prototypes/atlas/README.md) เปิด gs-crew-simple.html เลือกชั้นและงาน กางแถวห้องเพื่อดูและแก้ทีละจุด เก็บสรุป ประวัติ และเลือกหลายห้องไว้ในเครื่องมือ ใช้ข้อมูลสำเนาของทีมและบันทึกผลในเครื่อง รอเจ้าของลองบนมือถือก่อนนำขึ้นเว็บจริง

[ต้นแบบ CS และ gs-crew รอบเลือกชั้นแล้วเห็นห้อง](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับการชี้ กด เลือก และใช้คีย์บอร์ดทั้งสองธีม ช่างกรองงานยังไม่เสร็จและย้อนผลรายจุดได้ ทดสอบ Chromium ด้วย check.cjs, panels.cjs และ hover.cjs ใน prototypes/atlas ใช้สำเนาเดิม 03:37 น. บันทึกในเครื่องเท่านั้น ยังไม่ deploy รอเจ้าของลองบนมือถือจริงก่อนนำไปใช้

[Light และ Dark แยกตามแอป](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 เปิดตามเครื่องครั้งแรก สลับจากหัวเว็บได้ทั้ง CS และ gs-crew จำค่าแยกในเครื่อง ปรับสีปุ่ม พื้นแผง ภาพ และตาราง ทดสอบ Chromium ผ่าน ยังไม่ deploy รอประเมินบนมือถือจริงและให้เจ้าของเลือกแบบ

[สีตามเว็บ Grand Solaire](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 ปรับต้นแบบ CS และ gs-crew ตาม CSS ของ www.grandsolaire.com ใช้ทอง #A8885B ชาร์โคล #222222 ขาว #FFFFFF แยกสีสถานะงาน ตรวจสีปุ่ม พื้นแผง และเมนูที่เรนเดอร์ใน Chromium แล้ว รอดูบนมือถือจริงและให้เจ้าของเลือกแบบ ยังไม่ deploy

[ปรับหน้าต่างและการเคลื่อนไหว](../prototypes/atlas/README.md) · 22 ธ.ค. 2026 แก้พื้นดำในตัวอย่าง CS ห้อง 1002 เพิ่มไอคอนพื้นที่ ลากแผง ปัดภาพเปลี่ยนห้อง ปรับความชัดใน gs-crew ทั้งสองโหมด ทดสอบใน Chromium แล้ว รอเจ้าของดูแบบและลองบนมือถือจริง ยังไม่ deploy

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

- **Mobile (`≤699px`)**: keeps the one-handed bottom sheet with drag-down-to-close, plus `44px` prev/next buttons (`#shPrev` / `#shNext`) in the item sheet header.
- **Tablet (`700–900px`)**: `#sheet` opens as a compact centered popup dialog (`top: 50%; left: 50%`) with `44px` prev/next buttons.
- **PC (`≥901px`)**:
  - General sheets (menu, gallery, unit notes, print, export, settings, etc.) open as a **compact centered popup dialog** (auto-height up to `min(680px, 86vh)`).
  - Clicking an item in **Map (`#unit`), By-item (`#vItem` cells/rows), or Fix list (`#fixList`)** opens `#sheet.dock` as the same **floating anchored popup** (using full available screen height from `top: 76px` down to viewport bottom, `overscroll-behavior: contain` on `.side` and `.sheet`), with a **pointer arrow** positioned by `posDock()` (left or right side depending on space via `.dock-r`) and **no blocking `#scrim`**.
  - `render()` updates `#unit` live while `#sheet.dock` is open (using `unitTyping()` instead of `typing()`), so status changes and `‹` / `›` stepping reflect immediately; opening `editSheet` from a docked popup stays inside the same anchored popup.
  - PC keyboard shortcuts when not typing: `1`–`4` for status, `←`/`→` for prev/next item, `Esc` to close.
- **Item sheet title (`#shT.sht`)**: two-tier layout across all devices — top eyebrow shows the unit number badge + sector breadcrumb (`1203 › ผนังและฝ้า`, via `iGrp(i, u)`, no "ห้อง" prefix), bottom line shows the bold item name + muted secondary language subtitle (`กระเบื้อง Tiles`).
- **Unit note button (`#addNote`)**: moved from the bottom of `#unit` up into `.meta.umeta` beside the 🖼️ gallery button as a `📝` icon button (`.lnk.icb.galB`, centered icon, matching 20px red count badge).
- **Hover effects (`@media(hover:hover)`)**: consistent flicker-free hover feedback across all buttons (no `transform` or `filter` jitter on `.bmc`/`.bic`/`.stbtns`/`.list .card`; `biCross` deduplicates same-cell updates), scoped to hover-capable pointers so mobile touch stays clean.
- **Side list (`#recent`)**: removed the "ห้องที่มีงานค้าง" chip list at owner's ask (2026-12-13, cluttered); `#recent` now shows only "อัปเดตล่าสุด".
- **Executive Dashboard v2 (`renderDash`, `shipDash`)**: redesigned for the project owner — hero progress ring + 4-status stacked bar, 2×2 clickable KPI grid with 7-day momentum (`+N ห้อง (7 วัน)`, `+N ปิดใน 7 วัน`), prominent `📦 ของเข้า / ตู้สินค้า` card with 4 status counters (`เลยกำหนด` / `เข้าใน 7 วัน` / `รอโหลด` / `รับแล้ว`) + upcoming list, floor chart with `0/50/100%` guide lines, contractor progress rows with status pills, tabbed top-bottlenecks card (`ต้องแก้` / `ยังไม่ติดตั้ง` + Top 3 preview), clean team comparison table, and collapsible CS/sales strip at the bottom.
- **Floor plans 1–4 upload slots**: added `[1,1,"1",0]..[4,4,"4",0]` to `FPLAN` (excluded from `porig()` until uploaded; `hasFP(f)` gates map/unit `🏢` links), and uploaded `plans/f-1.webp`..`plans/f-4.webp` from `แปลน1-59.pdf` to R2 + `settings/plans`.
- **Sharp large-plan viewer (`lbOpen`)**: removed `will-change: transform` GPU texture blur on `.lbz`, raised plan zoom limit from `6×` to `14×` (double-tap `4×`), scales plan `<img>` at actual pixel dimensions so CAD text stays razor-sharp on iOS/Chrome, and added `−` / `1×` / `+` zoom controls (plus `+`/`-`/`0` keyboard shortcuts).

## Modal sheet owns the touches (2026-12-15)
- While `#scrim` shows, CSS `html:has(#scrim:not([hidden]))` sets `overflow:hidden` and a document `touchmove`
  guard stops any move that nothing inside the sheet can scroll. Cause of the owner's report "the drawer lets me drag
  what is behind it": iOS passes a scroll the sheet cannot use (short sheet, or at its end) on to the page.
- The PC docked popup (`#sheet.dock`) has no scrim on purpose: the page behind stays usable.

## Category order is per unit type
- A unit with a type orders its category sections by `TYI.ord[type]` (`sections(ty)`), saved by both the
  hold-drag of a heading (`dragEnd`) and the menu's move up/down. `GSET.order` is only the default for untyped units.
- The category menu header says "ลำดับ N จาก M" and that the order applies to every unit of that type; move
  up/down name the neighbour ("ไปไว้ก่อน …").

## Owner's ask (2026-12-15): a real multi-device standard
Desktop still feels like a stretched phone. The owner wants each screen size designed properly (phone first, then
tablet, then desktop), clean, complete, not wordy, with motion where it helps. Not started; design first.
- Design reference for that pass: the open-source `ui-ux-pro-max` skill (MIT, github.com/nextlevelbuilder/ui-ux-pro-max-skill),
  checked 2026-12-15: its SKILL.md and a `--domain ux` search work offline (Python, CSV data). Not installed in this
  repo yet; ask the owner before adding it under `.claude/skills/`.
- Item popup swipe (phone admins, 2026-12-19) was removed on 2026-12-20 (owner "หน้า cs เอาปุ่ม ถัดไป ก่อนหน้า กลับมา swipe ไม่ถูกใจ"): phones use the ‹ › buttons (`#shPrev`/`#shNext`, `stepItem`) like desktop; the `.car`, `.shGh` and `SW` code is gone.
