# Project wiki: Grand Solaire CS (read this first)

**Start here:** read [the current handoff](handoff.md) (live version, open questions, next step), then only the pages
your task needs. This file is a pointer list and is loaded into every session: put news in the handoff and history in the
[log](log.md), never here. Prototypes in `prototypes/` are local trials, not the live app.

An LLM-maintained wiki: the project's knowledge as small pages, so work stays correct after a context reset or
compaction. Code is the truth: when a page and the code disagree, trust the code and fix the page.

The working rules are in `CLAUDE.md` (every agent follows them).

| page | what it holds |
|---|---|
| [owner](owner.md) | how to work with the owner, their preferences and past choices |
| [ship](ship.md) | test, commit, deploy routine; starting a session |
| [code-map](code-map.md) | files, data model (D1 `docs` collections), app helpers |
| [traps](traps.md) | mistakes already made; read before editing `index.html` or tests |
| [ui-devices](ui-devices.md) | phone/tablet/desktop sheets, popups, scroll lock, category order |
| [photo-inbox](photo-inbox.md) | floor photo walk → AI room cut → room checking; R2 staging; AI cost |
| [photo-reading](photo-reading.md) | reading room photos without the API: steps, tool, saved knowledge |
| [crew-redesign](crew-redesign.md) | crew web redesign of 21 Dec: pain points, status words, flows, owner decisions; the screens are built |
| [crew-app](crew-app.md) | contractors' web `/crew` as it works now: accounts, teams, screens, offline saves |
| [crew-line](crew-line.md) | contractors in LINE (LIFF `/liff`), Telegram bots, office-v2 bot |
| [ui-audit](ui-audit.md) | UI/UX findings for CS and the crew web, what is fixed, CS map A parity list |
| [features](features.md) | what was built and why (history) |
| [data-facts](data-facts.md) | live data facts: floors, numbering, counts |
| [verify-live](verify-live.md) | checking on the live site with Playwright |
| [open-items](open-items.md) | decisions still open: ask the owner before building |
| [log](log.md) | dated change log |
| [archive-handoff](archive-handoff.md), [archive-crew](archive-crew.md) | history only; do not act on it |
| [field-review](field-review.md), [crew-gap-review](crew-gap-review.md), [crew-bug-review](crew-bug-review.md), [mobile-work-plan](mobile-work-plan.md) | finished reviews and plans of December 2026 |

Keeping it current: after every shipped change or owner decision, update the page it belongs to and add a line to
the log. Topic pages say how it is now; what was replaced goes to the log or an archive page.
