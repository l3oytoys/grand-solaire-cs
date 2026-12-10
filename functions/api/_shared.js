export const COLS = new Set(["r2", "units_extra", "issues", "items_extra", "settings", "unit_meta", "cs_log", "groups"]);
// Add-only: once written, a record in these collections cannot be changed or deleted.
export const LOCKED = new Set(["cs_log"]);
// Project settings only an admin may change: checklist items, and every settings doc except the per-unit bathroom side (mirror), which inspectors set on site.
export const adminOnly = (col, id) => col === "items_extra" || (col === "settings" && id !== "mirror");
export const ID_RE = /^[0-9A-Za-z_-]{1,64}$/;
export const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export function check(params) {
  const [col, id] = params.path || [];
  if (!COLS.has(col) || !ID_RE.test(id || "")) return null;
  return { col, id };
}
