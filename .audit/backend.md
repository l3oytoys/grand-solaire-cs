# Backend audit: Grand Solaire CS (correctness, security, data integrity)

Goal: find every backend bug and weakness in the live Worker + D1 app so they can be fixed. Slice: src/index.js, functions/api/**, schema.sql, scripts/*.mjs, wrangler.toml. Repo head 9f69cc6.

How it was proven: a scratch copy ran under `wrangler dev --local --port 8791` with a fresh local D1 (alice = admin, bob = user). Probe scripts you can rerun:
- /tmp/claude-0/s/523474919008/scratchpad/audit/be-probe.mjs (`node be-probe.mjs patch|patchdel|who|blob|cslog|enum|sync`)
- /tmp/claude-0/s/523474919008/scratchpad/audit/be-probe-overlap.mjs (the sync probe with the client's 15 s overlap)
- /tmp/claude-0/s/523474919008/scratchpad/audit/be-probe2.mjs (stale-array photo loss)
Nothing in /home/user/grand-solaire-cs was edited, and remote D1 and R2 were never touched.

---

## 1. PATCH and most PUTs are blind writes, so concurrent edits silently drop photos and notes (HIGH)

- Code: functions/api/doc/[[path]].js:40-50 (PATCH reads, merges and writes in separate steps with no version check). Lines 35-37 (PUT without `x-base` overwrites unconditionally). Only the r2 checklist sends `x-base` (public/index.html:906).
- Trigger through the client: public/index.html:1006, 1165 and 1771 build `ph`, `ph2` and `t` from the phone's local copy (`[...(ISS[id].ph2||[]), ...new]`, `v.t+" / "+t`) and PATCH the whole array or string. Phones poll every 15 s, so a copy up to 15 s old (or older while the screen was off) overwrites newer data.
- Proof (be-probe2.mjs). Bob PATCHes `ph2:["p_after_bob"]` and gets 200. Alice, whose phone still shows `ph2:[]`, PATCHes `ph2:["p_after_alice"]` and gets 200. Final `ph2` is `["p_after_alice"]`, so Bob's after-photo is unlinked.
- Proof of the server-side race (be-probe.mjs patch). Two concurrent PATCHes with different keys on one doc lost one key in **7 of 20** pairs.
- Impact: a defect's before/after evidence photo or note disappears from the record with no error. It survives only as an older row in the audit table.
- Fix: make PATCH conditional the way PUT is. Accept `x-base`, run `UPDATE ... WHERE at=?` with a `changes()`-gated audit, and return 409 with the current doc. Have the client send `ATS` on every set/update and rebuild from the fresh copy on 409, as `save()` already does.

## 2. PATCH after a concurrent DELETE returns 200 and is audited as an "edit" of a deleted record (MEDIUM)

- Code: functions/api/doc/[[path]].js:44 checks `del=0` in a SELECT, then line 49 runs `UPDATE docs SET data=?, at=? WHERE col=? AND id=?` without `del=0`. DELETE (lines 56-58) has the same read-then-write gap.
- Proof (be-probe.mjs patchdel). A PATCH and a DELETE ran concurrently on one issue. In **5 of 20** runs the PATCH returned 200 after the delete. The audit (newest first) reads `['edit','delete','set']`. The row stays `del=1` but its `data` is overwritten with the merged object instead of `{}`.
- Impact: the user is told the edit was saved while the record is actually deleted, and the legal trail shows an edit after the deletion.
- Fix: add `AND del=0` to the UPDATE, batch the audit insert with `WHERE changes()>0`, and return 404 when nothing changed. In DELETE, take the audited data from the same statement (for example `UPDATE ... RETURNING`) or gate it on `changes()`.

## 3. Audit "who" is the mutable, non-unique display name, so admins can make one user's actions look like another's (MEDIUM)

- Code: functions/api/doc/[[path]].js:4, 20, 28, 37, 49, 58 write `user.name` into `audit.who`. functions/api/users.js:17 lets an admin set any name, with no uniqueness check. The audit row stores no user id.
- Proof (be-probe.mjs who). Admin renames bob to "Alice". Bob writes an issue. The audit row reads `"who":"Alice"` and bob's `/api/me` returns `{"id":"bob","name":"Alice"}`. Afterwards nothing in that row or the docs table says the row came from bob. The rename is logged under col `users`, but tying it back requires cross-referencing timestamps by hand.
- Impact: inspection and handover records, which are legal evidence, cannot reliably say which account made a change. Two staff with the same name are indistinguishable.
- Fix: add a `uid` column to `audit` (ALTER TABLE ... ADD COLUMN uid TEXT) and write `user.id` next to the name in every insert. Reject duplicate display names in users.js.

## 4. Unauthenticated account lockout, which also reveals which login ids exist (MEDIUM)

- Code: functions/api/auth.js:44-53 locks any existing account after 5 wrong passwords for 15 minutes. An unknown id never locks (line 46).
- Proof (be-probe.mjs enum), signed out. Seven wrong guesses gave `bob:401,401,401,401,401,429,429` and `nosuchuser:401,401,401,401,401,401,401`. Bob's correct password then returned **429**. Bob stayed locked until an admin reset his password.
- Impact: anyone on the internet can keep any staff member or admin (ids look like `somchai`) unable to sign in or change their password with 5 requests every 15 minutes, and the 429 confirms that the id exists. Sessions that are already signed in keep working.
- Fix: return the same 401 for "locked" and "bad", and lock per (id, client IP) using `cf-connecting-ip` instead of per account. Alternatively, add a Cloudflare rate-limiting rule on /api/login.

## 5. Telegram photo destination sticks to a dead chat after the group upgrades to a supergroup, and the error is hidden (MEDIUM)

- Code: functions/api/tg.js:19 returns the saved group chat id forever (`if (saved?.chat && saved.type !== "private") return saved.chat`). functions/api/upload.js:26-27 maps every Telegram failure to `502 "telegram upload failed"` and drops `d.description` and `d.parameters.migrate_to_chat_id`. The README sets only TG_BOT_TOKEN, so production relies on this discovery, not TG_CHAT_ID.
- Trigger: Telegram gives a group a new `-100...` id when it upgrades to a supergroup, for example when an admin changes history visibility or the group grows. After that, sendPhoto to the old id fails with 400 "group chat was upgraded to a supergroup chat" and returns `migrate_to_chat_id`. Proven by code path. The Telegram behavior is documented API behavior and was not exercised here.
- Impact: every photo upload fails with "telegram upload failed" until someone edits the `_config/tg` row in D1 by hand, so inspections lose their photos.
- Fix: when `d.parameters?.migrate_to_chat_id` is present, save it to `_config/tg` and resend once. Log `d.description`. Set TG_CHAT_ID as a secret in production.

## 6. Before a group is saved, a stranger who messages or adds the bot becomes the photo destination (LOW)

- Code: functions/api/tg.js:3-12 and :21-23 pick the last group, or else the last private chat, found in `getUpdates` without checking who sent it, and save it permanently (line 22).
- Impact: during setup, or while only a private chat is saved, legal evidence photos can be posted to an outsider's Telegram chat. Proven by code path only.
- Fix: require TG_CHAT_ID and remove auto-discovery, or accept only a chat id that an admin confirms.

## 7. The sync `now` cursor can skip writes, and only the client's 15 s overlap hides it (LOW)

- Code: functions/api/sync.js:4 takes `now` before the SELECT. A PUT stamps `at = Date.now()` (doc/[[path]].js:16) before its D1 commit. A write stamped before `now` but committed after the SELECT is never returned by `since=now`.
- Proof (be-probe.mjs sync). With 300 concurrent writes and a reader chaining `since=now`, the reader missed **54** and then **45** writes. With the client's `since=LAST-15000` overlap (public/index.html:1235, be-probe-overlap.mjs) it missed **0**.
- Impact: today none, because the client overlap covers it. Any D1 commit slower than 15 s, a server clock skew across colos larger than 15 s, or a new client that trusts `now` will leave teammates' changes missing until a full reload.
- Fix: return `now: now - 15000` from the server so the contract is safe for every caller, or replace wall-clock `at` with a monotonic sequence such as `max(at)+1` set inside the write.

## 8. Retrying a cs_log write gets 409, and the client then creates duplicate legal entries; insert and audit are not atomic (LOW)

- Code: functions/api/doc/[[path]].js:17-21. `INSERT OR IGNORE` runs, then the audit row is inserted in a separate `.run()` that is not in a batch.
- Proof (be-probe.mjs cslog). The same PUT twice gives `200 {"ok":true}`, then `409 {"error":"locked"}`.
- Client path: public/index.html:2055-2057 generates a new id on every Save. If the first response is lost, the user sees "Not saved, try again", and the retry stores a second, duplicate locked step, possibly with the same customer round number `r`. If the audit insert fails after the doc insert, a locked record exists with no audit row.
- Fix: return 200 when the existing row's data equals the body (idempotent retry), and batch the two statements with `WHERE changes()>0`, as the x-base path does. Client: keep the id per open form.

## 9. Private photos and floor plans are sent as `public, max-age=31536000, immutable` (LOW)

- Code: functions/api/blob/[id].js:1 and :18. src/index.js:7 (`public, max-age=604800`) for /plans/*.
- Proof (be-probe.mjs blob). An authenticated GET returns `cache-control: public, max-age=31536000, immutable`. A signed-out GET of the same URL returns **401**.
- Answer to the brief's question: a signed-out person **cannot** get a photo from the server. src/index.js:28-30 authenticates before the blob handler runs, and `caches.default` (blob/[id].js:5-6) is read only inside the Worker after that check. The leak path is the device: after logout, a shared team phone's browser keeps every photo for a year and serves it without asking the server, and the `public` directive allows any shared intermediary to store it.
- Fix: send `private, max-age=31536000, immutable` to the client. Keep `public` only on the copy put into `caches.default` (`cache.put(key, new Response(res.clone().body, {headers: {...H, "cache-control": "public, ..."}}))`).

## 10. add-user.mjs demotes an admin when it is rerun to reset a password, and writes to production by default (LOW)

- Code: scripts/add-user.mjs:45 runs `INSERT OR REPLACE ... admin = ${flags.has("--admin") ? 1 : 0}`. Line 8 of upload-plans.mjs and line 43 of add-user.mjs default to `--remote`.
- Impact: `npm run user:add -- somchai "สมชาย"` run to reset an admin's password silently removes their admin rights and signs them out everywhere. Leaving out `--local` while testing writes to the live database. Proven by code path.
- Fix: keep the existing `admin` value unless `--admin` or `--no-admin` is given (`INSERT ... ON CONFLICT(id) DO UPDATE SET pw=..., name=...`). Require an explicit `--remote`.

---

## Checked and clean

- Every /api route except login and logout is behind `authenticate` (src/index.js:28-30). /api/users is admin-only (line 36). The session check joins `users.off = 0` and reads `admin` live, so disabling or demoting someone takes effect on their next request.
- Collection and id are whitelisted (`_shared.js:1-9`), so `_config` cannot be reached through /api/doc and sync excludes it. cs_log rejects PATCH and DELETE. All SQL is bound, with no dynamic IN lists, so the D1 100-parameter limit cannot be hit.
- x-base PUT is atomic: the upsert and the `changes()`-gated audit run in one batch.
- Uploads take only whitelisted image types. Stored content type plus `nosniff` means HTML bytes uploaded as `image/heic` are served as `image/heic` and do not render as a page. Blob ids are regex-checked before any R2 or Telegram call.
- Password hashing uses PBKDF2 with 100k iterations and a constant-time compare. A password change revokes other sessions. A reset or disable revokes all sessions.

## Unproven (not reproduced, worth a look)

- **Full audit export can exceed Worker memory.** `/api/audit?after=` returns 5000 rows per page (audit.js:13) and each row's `data` can be up to 20,000 chars (doc MAX). In the worst case that is about 100 MB of JSON, against a 128 MB Worker limit. Real rows are probably far smaller, so it was not measured.
- **`sync?since=0` is unpaginated** (sync.js:7), so the first load grows with every live doc. This overlaps the performance slice.
- **Telegram rejects some photos.** sendPhoto rejects images over 10 MB or with width+height over 10000. The client resizes to 1400 px, so this is unlikely. The 6×30 s server retry loop can hold an upload for about 3 minutes, and the client then retries, which posts duplicates to the chat.
- **`decodeURIComponent` on a malformed `%` throws a 500** instead of a 400 (src/index.js:38, 45). There is no data impact.
- **No audit rows for logins, failed logins or uploads.** This matters only if the legal standard requires access logs.

## Findings list
1. Blind PATCH/PUT drops concurrent photo and note edits: HIGH, functions/api/doc/[[path]].js:40-50 (and :35-37; client public/index.html:1006,1165,1771)
2. PATCH after DELETE returns 200 and is audited as edit: MEDIUM, functions/api/doc/[[path]].js:44-49 (DELETE :56-58)
3. Audit `who` is a mutable, non-unique display name: MEDIUM, functions/api/doc/[[path]].js:4; functions/api/users.js:17
4. Unauthenticated lockout DoS plus user enumeration: MEDIUM, functions/api/auth.js:44-53
5. Telegram chat stuck after supergroup upgrade, error hidden: MEDIUM, functions/api/tg.js:19; functions/api/upload.js:26-27
6. Telegram auto-discovery can pick a stranger's chat: LOW, functions/api/tg.js:3-23
7. Sync `now` cursor skips in-flight writes (masked by client overlap): LOW, functions/api/sync.js:4
8. cs_log retry 409 leads to duplicates; insert and audit not atomic: LOW, functions/api/doc/[[path]].js:17-21
9. Private photos and plans cached `public` for a year: LOW, functions/api/blob/[id].js:1; src/index.js:7
10. add-user.mjs demotes admins on rerun and defaults to remote: LOW, scripts/add-user.mjs:43-45
