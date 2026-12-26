export const COLS = new Set(["r2", "units_extra", "issues", "items_extra", "settings", "unit_meta", "cs_log", "groups", "ship", "inbox", "crew"]);
// Add-only: once written, a record in these collections cannot be changed or deleted.
export const LOCKED = new Set(["cs_log"]);
// Only an admin may change project settings: checklist items, and every settings doc except the per-unit bathroom side (mirror), which inspectors set on site.
// Contractor app members (crew) are approved, moved or removed by an admin only.
// Deliveries (ship) are kept up to date by everyone, but only an admin deletes one.
export const adminOnly = (col, id, method) => col === "items_extra" || col === "crew" || (col === "settings" && id !== "mirror") || (col === "ship" && method === "DELETE");
export const ID_RE = /^[0-9A-Za-z_-]{1,64}$/;
export const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export function check(params) {
  const [col, id] = params.path || [];
  if (!COLS.has(col) || !ID_RE.test(id || "")) return null;
  return { col, id };
}
