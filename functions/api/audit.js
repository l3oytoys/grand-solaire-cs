import { json } from "./_shared.js";
// Read-only history of every change.
//   ?after=<n>   oldest first, 5000 rows a page (full export)
//   ?latest=1&before=<n>   newest first, 300 rows a page (in-app log)
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  if (q.get("latest")) {
    const before = parseInt(q.get("before") || "0", 10) || 9e15;
    const room = q.get("room");
    const { results } = await (room
      ? env.DB.prepare("SELECT n,col,id,op,data,at,who FROM audit WHERE n < ? AND ((col IN ('r2','unit_meta','units_extra') AND id=?) OR json_extract(data,'$.k')=?) ORDER BY n DESC LIMIT 300").bind(before,room,room)
      : env.DB.prepare("SELECT n,col,id,op,data,at,who FROM audit WHERE n < ? ORDER BY n DESC LIMIT 300").bind(before)).all();
    return json({ rows: results });
  }
  const after = Math.max(0, parseInt(q.get("after") || "0", 10) || 0);
  const { results } = await env.DB.prepare("SELECT n,col,id,op,data,at,who FROM audit WHERE n > ? ORDER BY n LIMIT 5000").bind(after).all();
  return json({ rows: results });
}
