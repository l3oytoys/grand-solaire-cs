# Contractor app (LINE LIFF)

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

Owner decisions (2026-12-16): contractors (first: our own team **goi**, item **ตู้อ่าง**) open a LIFF page from a LINE
group command, see floors → rooms with unit types → their team's items, and enter work with photos. "ติดตั้งแล้ว" marks
the item **done in CS at once** (no CS approval). CS only uses the web app: they get a **NEW badge**, never LINE
messages (LINE pushes cost money). More teams later.

**Pieces**
- Page: `public/liff.html`, served at `/liff` (no CS login). `__CFG__` is replaced with `{liff: env.LIFF_ID, test: env.CREW_TEST==="1"}`.
- Server: `functions/api/crew.js`, routes `/api/crew/{me,join,data,set,photo,blob/<id>,plan/<name>.webp}`, mounted in `src/index.js` before the CS login check.
  - Auth: `Authorization: Bearer <LINE access token>` verified at `api.line.me/oauth2/v2.1/verify`; `client_id` must equal `LINE_LOGIN_CHANNEL` (wrangler.toml var, `2003699901` = office-v2's LINE Login channel; its LIFF ids start with it).
  - Tests: the harness runs `wrangler dev --var CREW_TEST:1` and sends `test:<userId>:<name>` (ASCII only: it is a header).
  - `data` sends only unit number, floor, type and the team's item statuses (no customer fields from units.json), plus issues of the team's items.
  - `set {k,i,v:"1"|"p",t,ph}`: v "1" writes `r2/<k>.e[i]="1"` (x-base loop; a unit with no r2 doc starts from its units.json seed), and both add an `issues` note `{st:"note", t:"สถานะ: เสร็จ\n…", ev:"1", crew:{id,n,pic,tm,tn}}`. Audit who = `<LINE name> (LINE <team name>)`.
- Data: `settings/crews` = `{list:[{k,n,items:[itemId]}]}`; collection `crew` (id = LINE userId) = `{n,pic,tm,ok,at}`. Both admin-only writes (`adminOnly`).
- CS app: NEW for **every user** (owner 2026-12-16 "ตัว new งานนี้เอาเพิ่มได้เลย" after the first real use); team settings stay admin-only. `crewMark` (NEW on map cells + `#crewBar` "ใหม่จากช่าง N" → `crewSheet`), `crewItems` (NEW on item chips), `crewOpen` (opening a unit marks it seen; per browser in localStorage `gsCrewSeen`), `crewTag` in history bubbles, menu `m-crew` (admins) → `crewAdmSheet` (teams, items, approve/remove members).
- Contractor app speed (owner "แอพช่างมันช้า", "ต้องไม่มีโหลดนานเกินไป"): one `data` call at boot (~40 KB: issues filtered to the team's items in SQL, r2 reads only `$.b` and the team's `$.e."<id>"` via `.raw()`), auth cached (isolate Map + `caches.default`, 10 min), unit list cached 60 s, photos upload on pick, save updates locally with no reload. New UI must work from the loaded `D` only, no extra requests.
- Note count + quick texts (owner picked mockup A, 2026-12-16): purple `.bdg` count on room cells (floor grid and search results) and `💬 N` (`.cmt`) on the item card = `nNotes(k,i)` over `D.iss`; chips `[data-qt]` under `#t` = `qtTexts(i)`, phrases split on `,`/newline from that item's notes, minus `สถานะ:` lines and `แจ้งปัญหา`, most used first, top 8; tap appends with ", ".
- Back swipe (owner 2026-12-16 "เอา back กลับมาด้วยที่ลากข้างจอ ไม่ใช่ปิด liff"): every screen is a history entry. `go(v,"push"|replace)` sets `V` with state `{V,d,p}`; `up(v)` (back buttons) calls `history.back()` when `p` is that screen, else replaces; the plan overlay pushes `{pv:1}`; `popstate` restores `V` (closing a plan keeps the form). LIFF closes only from depth 0.
- Team change (owner 2026-12-16 "เพิ่มแล้วมันไปเข้าทีมอื่นต้องให้มันปรับได้"): `crewAdmSheet` shows a team `<select data-crtm>` per member (approved, when there is more than one team; pending, also when its team is gone) → PATCH `crew/<id>` `{tm}`. Approved members whose team was deleted show under "ไม่มีทีม".
- Speed part 3 (owner "แก้เรื่องช้าด้วย", 2026-12-16): LINE verify + profile in parallel; `member()` reads crew + settings/crews at once and caches approved members 30 s per isolate for photo/plan requests only (data/set always re-read: removal is immediate, backend test); `data` reads typeitems and plans in the same `Promise.all`. Client: last data kept in localStorage `gsCrewD` and shown before LIFF init (`api()` waits on `TOKP`); fresh data replaces it (typed note kept); network failure keeps the cache with a toast; 403/401 clears it.
- Progress (owner picked mockup A, 2026-12-16): floor cells show `done/total` + `.mini` bar; floor page has `#ftot` "x/y ห้องเสร็จในชั้นนี้" with green+orange bar. `uSt` gives `g` (grey) when nothing is entered yet, `w` (yellow) only when partly done.
- Edit own entry (owner 2026-12-16 "เพิ่มกดค้างแก้ไข เวลาส่งผิด", "ใส่ ux ui interactive ด้วย"): press and hold 500 ms (or contextmenu/right-click) on my own `[data-nid]` entry (room history rows, history-tab cards) → bottom sheet `#ed` (slide-up, vibrate): change text `#eds`, delete `#edd` (two taps). `POST /api/crew/fix {id,t}|{id,del:true}`: only `crew.id===me` (403 otherwise); edit keeps the "สถานะ: เสร็จ"/"แจ้งปัญหา" head line and sets `edited` (`ed` → "แก้ไขแล้ว"); delete soft-deletes with an audit row and, for a done note with no other live `ev:"1"` note on that item, sets `r2.e[i]="w"`. Buttons/cells scale on press.
- Floor-plan groups are copied in `liff.html` (`FPLAN`); keep them in step with `index.html`.

**LINE side (office-v2, repo `l3oytoys/office-v2`)**
- Bot webhook `functions/api/webhook.ts`; any `flex_templates` row with `trigger_str` (comma list) replies its stored payload (Admin > LINE Flex), so `#ติดตั้ง,#install` is one row with a button to `https://liff.line.me/<LIFF_ID>`. Replies are free; pushes cost.
- The LIFF app itself must be created by the owner in LINE Developers under channel 2003699901, endpoint `https://cs.aehome.workers.dev/liff`, scope profile. Created by the owner 2026-12-16: LIFF ID `2003699901-bsMFjuhv` (`LIFF_ID` in wrangler.toml).
