# Log

Append one line per change, decision or lesson: `YYYY-MM-DD · what · where`. Newest at the bottom.

- 2026-12-09 … 12-13 · see [features](features.md) for everything built before the wiki existed
- 2026-12-15 · category hold-drag now saves the per-type order; menu shows position and neighbour · [ui-devices](ui-devices.md)
- 2026-12-15 · inbox triage taps keep the sheet's scroll position · [photo-inbox](photo-inbox.md)
- 2026-12-15 · inbox photos staged in R2, sent to Telegram once on use; upload retry key stops duplicate posts · [photo-inbox](photo-inbox.md)
- 2026-12-15 · AI reads the unit number only, at pauses between rooms · [photo-inbox](photo-inbox.md)
- 2026-12-15 · modal sheet blocks scrolling/dragging the page behind · [ui-devices](ui-devices.md)
- 2026-12-15 · wiki replaces HANDOVER.md (deleted); `wiki-keeper` agent added · [index](index.md)
- 2026-12-15 · AI reads every photo again (owner: counting seconds is not reliable); 384 px images keep it cheap · [photo-inbox](photo-inbox.md)
- 2026-12-15 · triage redesign v2 mockups (checklist-first, "ที่เหลือผ่านหมด") shown; waiting for the owner · [photo-inbox](photo-inbox.md)
- 2026-12-15 · triage v2 rejected ("ต้อง simple กว่านี้"); v3 defects-only clickable prototype published (private artifact) · [photo-inbox](photo-inbox.md)
- 2026-12-15 · triage v3 rejected (keep our UI; "simple" = simple steps); v4 = check photos inside the existing unit page, mockups shown · [photo-inbox](photo-inbox.md)
- 2026-12-15 · shipped walk-photo checking inside the unit page (owner picked v4), version 2e4846b6 · [photo-inbox](photo-inbox.md)
- 2026-12-15 · all entry points (hub room list, 📥 icon, one-room sort) open the walk-photo viewer; old sheet under "จัดการรูป" · [photo-inbox](photo-inbox.md)
- 2026-12-15 · several walk photos per job (pick thumbnails in the item popup); a tap beside a photo in the lightbox closes it; version 0334fb8b · [photo-inbox](photo-inbox.md)
- 2026-12-15 · old room-photo sheet merged into the viewer (camera/add/whole-unit/delete there, opens with no photos); new version = tap bar, no auto reload (owner); version dcb91e5a · [photo-inbox](photo-inbox.md), [owner](owner.md)
- 2026-12-15 · owner: room checking is hard to use. Their real flow: walk the floor, door-number photo splits rooms → upload → sort → check each room item by item against its photos, attach a photo only where wanted; fewest taps, zoomable photos. v5 mockups (photo stays visible, 📎 ใช้รูปนี้ on the photo, status = save + next item) shown; waiting for the owner · [photo-inbox](photo-inbox.md)
- 2026-12-15 · v5 room check shipped to admins only (📎 on the photo, popup below the photo, status = save + next item); non-admins keep v4; menu switch "ดูแบบผู้ใช้ทั่วไป" for admins · [photo-inbox](photo-inbox.md), [owner](owner.md)
- 2026-12-15 · flaky once: "a read-only user sees the read-only badge…" timed out on the #warn text; passed on rerun · [traps](traps.md)
- 2026-12-16 · photo flicker on › fixed: re-renders keep the viewer's <img> (`ibvKeep`), a new photo swaps in once decoded; owner then asked for "หน้าเลือก status แบบเดิม" (asking which part) · [photo-inbox](photo-inbox.md)
- 2026-12-16 · owner picked "หน้าตา popup แบบเดิม": v5 popup back to its usual look (no fixed half viewer), keeps 📎 + auto-next, adds a row of all room photos + 🔍 ดูรูปใหญ่ (lightbox with 📎); flaky once: non-admin walk test timed out on "2/3" after ›, passed on rerun · [photo-inbox](photo-inbox.md)
- 2026-12-16 · v5 popup revert deployed (aa730486, live-checked); LIFF contractor app mockup (#ติดตั้ง command → floors/rooms/types → fill + photos) sent, waiting for answers · [open-items](open-items.md)
- 2026-12-16 · owner: contractor entries flow into CS with contractor info; contractors see type/floor plans; mockup ⑥–⑧ sent · [open-items](open-items.md)
- 2026-12-16 · owner answered the contractor-app questions (team goi, ตู้อ่าง first, CS re-check, history); explored office-v2 bot; mockup ⑨–⑬ sent · [open-items](open-items.md)
- 2026-12-16 · owner: no CS approval step; contractor install = done + NEW badge for CS; responsible = team goi; other teams later; mockup Ⓐ–Ⓓ sent · [open-items](open-items.md)
- 2026-12-16 · contractor LINE app built: /liff + /api/crew (LINE token auth, team goi), CS NEW badge + ทีมช่าง LINE admin sheet (admins only); no LINE pushes (owner: they cost money, CS uses only the web) · [crew-app](crew-app.md)
- 2026-12-16 · LIFF 2003699901-bsMFjuhv set (LIFF_ID); office-v2 flex template fx_crew (#ติดตั้ง, #install, #ช่าง) added · [crew-app](crew-app.md)
- 2026-12-16 · owner: contractor app works in LINE; NEW badge released to all CS users (team settings stay admin) · [crew-app](crew-app.md)
- 2026-12-16 · owner: contractor app slow → /api/crew/data reads only the team's notes + r2 b/e (1.84 MB → ~0.32 MB from D1), unit list cached 60 s, LINE token check cached 10 min (caches.default), app loads data in one call, uploads photos on pick, updates itself after a save · [crew-app](crew-app.md)
- 2026-12-16: crew data r2 narrowed to the team's items (~13 KB, total ~40 KB).
- 2026-12-16: contractor app: note count badge (💬) on rooms and item card, tap-to-add quick texts from earlier notes (owner picked mockup A).
- 2026-12-16: contractor app: LINE back swipe steps back room → floor → floors (history entries) instead of closing LIFF.
- 2026-12-16: CS walk-photo check (frontend.mjs ~1057, '2/3') failed 3 full runs in a row, passed alone and on the 4th full run: load-timing flake, not yet fixed.
- 2026-12-16: CS admin sheet: move a contractor to another team (dropdown), list members of deleted teams.
- 2026-12-16: contractor app speed part 3: opens instantly from last data (localStorage), parallel LINE/D1 reads, member cache 30 s.
- 2026-12-16: walk-photo check now waits for the 'added 3 photos' toast before stepping (fixes the load flake at ~1057).
