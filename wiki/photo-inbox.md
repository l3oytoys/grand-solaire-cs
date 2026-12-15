# Photo inbox: shoot a whole floor, sort by room, then check each room

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

## The owner's workflow (2026-12-15, their words summarised)
Walking and recording item by item is too slow. Instead the inspector photographs a whole floor in one walk:
for each room, first the **entrance door with its unit number**, then everything from the door to the balcony.
All photos go up as one batch. The AI only **cuts the batch into rooms** at the door photos. Each room's photos
are then checked like a site walk: which items need fixing, which are not installed, which pass.
One photo can show several jobs, and a room needs statuses for many items, not only the ones in photos.

## Storage: R2 staging, Telegram once
- `uploadOneToInbox` shrinks the photo (1280 px) and keeps it on the phone (`keepPh(..., stage=true)`), then the
  outbox uploads it with `/api/upload?stage=1`: R2 object `p…` with customMetadata `stage=1`. **No Telegram post.**
- When a record uses a photo, `promoteIb(rows, cap)` calls `POST /api/promote {id, cap}`
  (`functions/api/upload.js` `onPromote`): sends it to Telegram once with the record's caption, deletes the R2 copy
  and its thumb, stores `pm/<id>` → Telegram id so a retry returns the same id. The inbox doc's `ph` becomes the `t_` id.
  Without a Telegram group the photo stays in R2 and loses the stage mark.
- A photo thrown away (`ibDiscard`) calls `DELETE /api/stage/<id>`; only objects marked `stage=1` are removed.
- Every other photo upload sends `&lid=<phone id>`: the server stores `up/<lid>` → id, so a phone that timed out
  and retried gets the first result instead of a second Telegram post (Telegram 429 waits made this happen before).
- The owner said NO to moving all photos to R2 (cost). Staging is small and temporary, so it fits the free tier.

## Intake (`streamBulkDrop`, state `BULK`)
- One queue. Photos picked while a batch is still being taken in join it (`BULK.q`).
- Progress shows in the hub (`#ibProg`, `bulkHTML()`) and the upload badge; closing a sheet does not stop it.
- Each photo starts uploading right after it is shrunk (`flush()` per photo; `flush1` re-reads IndexedDB keys
  before it stops). A photo that cannot be shrunk and is over 1.5 MB fails instead of storing the full file.
- `beforeunload` warns while a batch is being taken in.

## AI room cut (`openCloudSort`, `runCloudAIScan`, `functions/api/ai.js`)
- Prompt asks for the unit number only: `{"room":"433"}` or `{"room":null}`; `max_tokens` 24. No item list, no
  hints (the owner: nothing unnecessary; save Cloudflare AI tokens).
- Every photo is read (`aiTargets`): the owner said time between shots is not reliable for finding room starts
  (2026-12-15), so there is no time-gap skipping. Each read is cheap instead: 384 px image (`shrinkForAI`) from
  `/api/blob` (R2 while staged), one-line prompt, `max_tokens` 24.

## Checking walk photos in the unit page (`IBV`, shipped 2026-12-15, the owner's pick "แบบที่ 4")
- The unit page's "มีรูปรอคัด" bar (`.ibBar`, `data-ibv`) opens the viewer `ibvOpen(k)`: `IBV={k,a:[[inbox id, photo id]],i,att,tg,end}`.
  Phone: sticky `#ibvU .ibv` at the top of `#unit` (photo 30vh, thumbnails, swipe, "จบ"). Desktop (>900 px): the
  big photo in `#ibv` inside `#vMap>section` (body class `ibvOn` hides the map), ← → keys, and a bar with "จบ" in the unit panel.
- The usual item popup (`itemSheet`) gains one row `ibvAtHTML(i)` "แนบรูปที่ N" (checkbox `#ibvAtt`, on by default).
  Picking a status (the `data-st` click) calls `ibvUse`: `promoteIb` sends the photo to Telegram once, the inbox doc
  goes, the photo stays in `IBV.a` with its new id so it can go with more items. Status ✗ adds it to the open
  defect's `ph`; other statuses put it on the status note (`cmNote(..., phs, st)`). Same status again with the row
  on still attaches the photo.
- "จบ" (`ibvEnd`): if photos were not used, asks "ลบทิ้ง" (`ibDiscard` each) or "เก็บไว้" (stay in the inbox).
- Every way into a room's photos opens the viewer (`ibvGoRoom`): the hub's room list (`data-ibopen`), the 📥 icon
  (`data-rinbox`, when the room has photos), and sorting a batch into one room. The owner looked for it under "คัดรูป"
  first (2026-12-15). The old sheet `roomInboxSheet` stays under "จัดการรูป" in the viewer (`data-ibmg`) and opens from
  the 📥 icon when the room has no photos (to add some).
- Test: frontend "walk photos open on the unit page…".

## Room triage sheet (`roomInboxSheet`, older)
- Pick photos, pick ONE item + status, save; photos leave the inbox. Re-render keeps the scroll position.
- **v2 (checklist-first) rejected 2026-12-15:** owner: "logic ยังแปลกๆ … มันต้อง simple กว่านี้", look at how
  inspectors really check. Inspection and snag apps record **only defects** (photo → item → status); everything
  else passes.
- **v3 rejected 2026-12-15:** owner: "simple" means simple to USE (the steps), not a new look; keep the web app's
  own UI. Also no: defects-only with "the rest = done".
- **v4 picked and shipped 2026-12-15** (see the section above).
