import { json } from "./_shared.js";
// The walk photos of a unit that have left its inbox: [inbox id, photo id, time taken]. The app shows the ones that are on the unit's
// records in the sorting strip again, in their old place (owner 2026-12-25 "เวลากลับมาอีกรอบ ไม่ต้องล้างรูปออก ในการคัด").
// The inbox doc is emptied when a photo is used; its audit row keeps it. The unit's rows come from the index audit_room_key.
export async function onRequestGet({ request, env }) {
  const k = new URL(request.url).searchParams.get("k") || "";
  if (!/^[\w-]{1,40}$/.test(k)) return json({ error: "bad unit" }, 400);
  const { results } = await env.DB.prepare("SELECT id, json_extract(data,'$.ph') ph, json_extract(data,'$.at') at FROM audit WHERE json_extract(data,'$.k')=? AND +col='inbox' AND op='delete' ORDER BY n LIMIT 1000").bind(k).all();
  return json({ rows: results.filter((r) => typeof r.ph === "string").map((r) => [r.id, r.ph, Number(r.at) || 0]) });
}
