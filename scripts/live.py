"""Read and write the LIVE app (https://cs.aehome.workers.dev) through its own API, as a signed-in admin.

The password is never stored: pass it in the environment for one run only.
    P='<password>' python3 -i scripts/live.py            # explore: docs, units, live_units() are loaded
    P='<password>' DRY=1 python3 my_change.py            # a change script: exec this file first, print the plan
    P='<password>' python3 my_change.py                  # then write for real

In a change script:
    exec(open('scripts/live.py').read())
    for k, d in r2.items(): ...
    put('r2', k, new_data, base=d['at'])                 # base = the doc's current top-level `at` (409 if it moved: re-sync and retry)

Rules (learned the hard way):
- Always run with DRY=1 first and show the counts to the user before writing.
- Write one doc at a time with put(); never bulk-overwrite what you did not read in this run.
- Change only what was asked (e.g. "only items not checked yet" = skip any value other than '-').
- On 409 conflicts: re-sync (sync()) and retry the failed ids; teammates may be saving at the same time.
"""
import json, os, re, ssl, time, urllib.error, urllib.request, http.cookiejar

BASE = os.environ.get('GS_BASE', 'https://cs.aehome.workers.dev')
CA = '/root/.ccr/ca-bundle.crt'  # agent proxy CA in Claude cloud sessions; falls back to system CAs elsewhere
_ctx = ssl.create_default_context(cafile=CA) if os.path.exists(CA) else ssl.create_default_context()
_op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()), urllib.request.HTTPSHandler(context=_ctx))
DRY = bool(os.environ.get('DRY'))
N = 29  # length of a unit's status string `b` (29 built-in items)


def req(m, p, body=None, h={}):
    r = urllib.request.Request(BASE + p, method=m, data=None if body is None else json.dumps(body).encode(),
                               headers={'content-type': 'application/json', 'user-agent': 'curl/8.5.0', **h})
    try:
        with _op.open(r) as x:
            return x.status, json.loads(x.read() or b'null')
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def now():
    return int(time.time() * 1000)


def key(n):
    """Unit number -> doc id, the same rule as the app: '1053' -> 'u1053', '33-S' -> 'u33-S'."""
    return 'u' + re.sub(r'[^0-9A-Za-z]+', '-', str(n))


def sync():
    """Load every doc. Sets globals: docs, units (units.json rows), meta, extra, r2, issues."""
    global docs, units, meta, extra, r2, issues
    docs = req('GET', '/api/sync?since=0')[1]['docs']
    units = req('GET', '/units.json')[1]
    live = lambda c: {d['id']: d for d in docs if d['col'] == c and not d['del']}
    meta = {k: d['data'] for k, d in live('unit_meta').items()}   # per-unit overrides of units.json (type, gone, ...)
    extra = {k: d['data'] for k, d in live('units_extra').items()}  # units added by hand / combined rooms (`of`)
    r2 = live('r2')        # item statuses per unit: data.b (29 chars), data.e (custom item id -> status)
    issues = live('issues')  # defects / notes: data.k unit id, data.i item (-1 = whole unit), data.st open|fixed|closed|note


def put(col, id, data, base=0):
    """Write one doc. base: the current doc's top-level `at` (0 for a new doc). Returns the HTTP status."""
    if DRY:
        return 0
    return req('PUT', f'/api/doc/{col}/{id}', data, {'x-base': str(base)})[0]


def live_units():
    """{unit id: seed status string} for every unit the app shows (units.json minus gone, plus units_extra).
    Seed = units.json bits with 1 -> '1' (done) and 0 -> 'w' (not installed); combined rooms merge their parts."""
    s0 = {}
    for r in units:
        b = r[7] if isinstance(r[7], str) and len(r[7]) == N else '-' * N
        s0[key(r[0])] = b.replace('1', '#').replace('0', 'w').replace('#', '1')
    U = {k: b for k, b in s0.items() if not meta.get(k, {}).get('gone')}
    for k, v in extra.items():
        if v.get('gone') or meta.get(k, {}).get('gone'):
            continue
        b = s0.get(k)
        if not b and v.get('of'):
            ps = [s0[p] for p in v['of'] if p in s0]
            if ps:
                b = ''.join('w' if any(p[j] == 'w' for p in ps) else '1' if any(p[j] == '1' for p in ps) else '-' for j in range(N))
        U[k] = b or '-' * N
    return U


_s, _ = req('POST', '/api/login', {'id': os.environ.get('GS_USER', 'ae'), 'pw': os.environ['P']})
assert _s == 200, f'login failed: {_s}'
sync()
print(f'signed in; {len(docs)} docs, {len(units)} units.json rows{" (DRY run: put() writes nothing)" if DRY else ""}')
