import { json } from "./_shared.js";
// Read-only history of every change. ?after=<n> pages through it, 5000 rows at a time.
export async function onRequestGet({ request, env }) {
  const after = Math.max(0, parseInt(new URL(request.url).searchParams.get("after") || "0", 10) || 0);
  const { results } = await env.DB.prepare("SELECT n,col,id,op,data,at FROM audit WHERE n > ? ORDER BY n LIMIT 5000").bind(after).all();
  return json({ rows: results });
}
