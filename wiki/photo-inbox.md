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

## Room triage (`roomInboxSheet`)
- Today: pick photos, pick ONE item + status, save; photos leave the inbox. Re-render keeps the scroll position.
- **v2 (checklist-first) rejected 2026-12-15:** owner: "logic ยังแปลกๆ … มันต้อง simple กว่านี้", look at how
  inspectors really check. Inspection and snag apps record **only defects** (photo → item → status); everything
  else passes.
- **v3, clickable prototype (private artifact "ต้นแบบ: ตรวจห้องจากรูป", waiting for the owner):** photo-first,
  defects only. Phone: big photo with story bars; bottom buttons ต้องแก้ / ยังไม่ติดตั้ง / "ไม่มีงาน ถัดไป"; a
  status button opens an item picker (recent items first, then the app's GROUPS), and one tap tags the photo,
  with an undo toast. The last photo opens the room summary: jobs found with their photo, last round's open jobs
  not seen this time (ยังค้าง / เสร็จแล้ว), "อีก N รายการ ไม่เจอปัญหา → เสร็จ" (on by default), "+ เพิ่มงานที่ไม่มีในรูป",
  then "บันทึก 911 แล้วไปห้อง 912". 11 photos with 3 jobs took 19 taps. ≥820 px: photo left, panel right with
  the mode (F / W), item search (type + Enter) and the room's jobs; one click per job; ← → photos, S summary.
  Do not build until the owner picks.
