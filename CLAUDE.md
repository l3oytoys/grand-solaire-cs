# Grand Solaire CS

Two live apps used on site every day: CS (`public/index.html`) and the contractors' web (`public/crew.html`). The wiki is
this project's memory. Its index is loaded at every start: read `wiki/handoff.md`, then the pages your task needs, and
read them again after a compaction instead of relying on the summary.

- Reply to the owner in Thai, short: what changed, what was checked, what to watch out for.
- Read `wiki/traps.md` before editing `public/*.html` or tests: those files are single-line functions, and the same
  mistakes have broken the live app before.
- While working: `bash scripts/check.sh` after an edit, then only the checks for what changed, once (`ONLY="name"`).
  Run the full suite once, before release. Don't rerun passing tests, benchmark, or compare old and new unless asked.
  Check as much as needed for a fault that is hard to reproduce, a schema change, or a change to live data.
- Do what was asked. For a bug, fix the cause and look for the same cause in both apps. List other ideas at the end.
- Release: commit, `bash scripts/test-all.sh` (4 PASS), `bash scripts/ship.sh`. The owner approved deploys of tested changes
  for good, so don't ask first. Live data changes and merging a pull request need their word each time.
- A redesign or new screen needs mockups and the owner's pick first (`wiki/owner.md`).
- Keep the owner's password and customers' personal data out of files, commits and notes: this repository has been public.
- After a release or an owner decision, update the wiki page it belongs to, `wiki/handoff.md` and one line in `wiki/log.md`.
- One chat per job. When a job is done and the next is unrelated, suggest a new chat: long ones lose rules in compactions.
