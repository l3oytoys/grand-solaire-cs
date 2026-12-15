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
- **Redesign, second version (mockups shown 2026-12-15, waiting for the owner's pick):** checklist-first room
  check. Photo on top (30% of a phone screen) with the film strip laid over its bottom edge; section tabs with
  counts; one row per item with ✓ / ✗ / ⏳ icon buttons; ✗ opens a note line, quick chips and the attached photos
  (the photo on screen is attached by itself, others can be added); a photo badge counts the items it is attached
  to; bottom bar "ที่เหลือผ่านหมด (N)" + "บันทึก <unit> → ห้องถัดไป". Desktop: photo + strip on the left, checklist
  on the right, keys ← → photo, ↑ ↓ item, 1 2 3 status, Enter save room. Hub: one "เพิ่มรูปทั้งชั้น" button,
  intake progress, AI result, photos with no unit number, rooms by floor with checked x/total. SVG icons, no emoji.
  The first version (photo-first, one photo at a time) was set aside. Do not build until the owner picks.
