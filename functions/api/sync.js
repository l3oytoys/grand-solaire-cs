import { json } from "./_shared.js";
export async function onRequestGet({ request, env }) {
  const since = Math.max(0, parseInt(new URL(request.url).searchParams.get("since") || "0", 10) || 0);
  // `now` is read before the SELECT, and a write stamps its `at` before its commit lands, so a write in flight right now can
  // commit with an `at` below `now` and be missed by `since=now`. Callers must overlap: the app asks for since=LAST-15000.
  const now = Date.now();
  const q = since
    ? env.DB.prepare("SELECT col,id,data,at,del FROM docs WHERE at > ? AND col != '_config'").bind(since)
    : env.DB.prepare("SELECT col,id,data,at,del FROM docs WHERE del = 0 AND col != '_config'");
  const { results } = await q.all();
  return json({ now, docs: results.map(r => ({ col: r.col, id: r.id, del: !!r.del, at: r.at, data: r.del ? null : JSON.parse(r.data) })) });
}
