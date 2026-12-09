export async function onRequestGet({ request, env }) {
  const since = Math.max(0, parseInt(new URL(request.url).searchParams.get("since") || "0", 10) || 0);
  // `now` is read before the SELECT, and a write stamps its `at` before its commit lands, so a write in flight right now can
  // commit with an `at` below `now` and be missed by `since=now`. Callers must overlap: the app asks for since=LAST-15000.
  const now = Date.now();
  const q = since
    ? env.DB.prepare("SELECT col,id,data,at,del FROM docs WHERE at > ? AND col != '_config'").bind(since)
    : env.DB.prepare("SELECT col,id,data,at,del FROM docs WHERE del = 0 AND col != '_config'");
  const { results } = await q.all();
  // `data` is stored as JSON text (written by JSON.stringify), so it is spliced in as is instead of parsed and stringified again.
  // The body is the same bytes as JSON.stringify({ now, docs: [{ col, id, del, at, data }] }) would give.
  const body = `{"now":${now},"docs":[${results.map(r => `{"col":${JSON.stringify(r.col)},"id":${JSON.stringify(r.id)},"del":${!!r.del},"at":${r.at},"data":${r.del ? "null" : r.data}}`).join(",")}]}`;
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
