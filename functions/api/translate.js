import { json } from "./_shared.js";
// Machine translation of the team's free-text notes, Thai <-> English, for reading only: the stored note never changes.
// Each (target language, text) pair is translated once and kept in the tr table, so every phone after the first reads the cache.
// No AI binding, or a model answer that is not a JSON array of the same length, leaves those texts untranslated (null).
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast", MAX = 40, LEN = 1000, CHUNK = 20;
const prompt = (to) => "You translate short defect notes written by inspectors in a condominium construction handover app. " +
  `Translate each note to ${to === "en" ? "English" : "Thai"}. Use the words a site engineer would use (tile, grout, skirting, ceiling access panel, sprinkler, silicone). ` +
  "Keep numbers, unit numbers and brand names. Fix obvious typos. Reply with only a JSON array of strings, same order and length as the input.";
async function ask(env, to, texts) {
  const r = await env.AI.run(MODEL, { messages: [{ role: "system", content: prompt(to) }, { role: "user", content: JSON.stringify(texts) }], max_tokens: 2000, temperature: 0 });
  let out = r?.response;
  if (typeof out === "string") { const m = out.match(/\[[\s\S]*\]/); out = m ? JSON.parse(m[0]) : null; }
  return Array.isArray(out) && out.length === texts.length && out.every((x) => typeof x === "string" && x.trim()) ? out.map((x) => x.trim().slice(0, 2 * LEN)) : null;
}
export async function onRequestPost({ request, env }) {
  let b; try { b = JSON.parse(await request.text()); } catch { return json({ error: "bad body" }, 400); }
  const to = b?.to, texts = b?.texts;
  if ((to !== "en" && to !== "th") || !Array.isArray(texts) || !texts.length || texts.length > MAX || !texts.every((t) => typeof t === "string" && t.trim() && t.length <= LEN)) return json({ error: "bad body" }, 400);
  const key = (t) => to + "\n" + t, got = new Map();
  const rows = await env.DB.prepare(`SELECT k,out FROM tr WHERE k IN (${texts.map(() => "?").join(",")})`).bind(...texts.map(key)).all();
  for (const r of rows.results) got.set(r.k, r.out);
  const miss = [...new Set(texts.filter((t) => !got.has(key(t))))];
  if (miss.length && env.AI) for (let i = 0; i < miss.length; i += CHUNK) {
    const part = miss.slice(i, i + CHUNK);
    let out = null; try { out = await ask(env, to, part); } catch (e) { console.error("translate", e && e.message); }
    if (!out) continue;
    const at = Date.now();
    await env.DB.batch(part.map((t, j) => env.DB.prepare("INSERT OR REPLACE INTO tr (k,out,at) VALUES (?,?,?)").bind(key(t), out[j], at)));
    part.forEach((t, j) => got.set(key(t), out[j]));
  }
  return json({ out: texts.map((t) => got.get(key(t)) ?? null) });
}
