import { json } from "./_shared.js";
import { bumpAIUsage } from "./ai.js";
// Machine translation of the team's free-text notes, Thai <-> English, for reading only: the stored note never changes.
// Each (target language, text) pair is translated once and kept in the tr table, so every phone after the first reads the cache.
// No AI binding, or a model answer that is not a JSON array of the same length, leaves those texts untranslated (null).
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast", MAX = 40, LEN = 1000, CHUNK = 20;
// The glossary keeps site words in Thai (grout = ยาแนว, not "grout"); the model left them in English or translated them literally without it.
const GLOSSARY = "grout=ยาแนว; tile grout=ยาแนวกระเบื้อง; skirting=บัวพื้น; cornice=บัวฝ้า; ceiling=ฝ้า; close ceiling=ปิดฝ้า; " +
  "ceiling access panel / service hole=ช่องเซอร์วิสฝ้า; sprinkler=สปริงเกอร์; silicone / sealant=ซิลิโคน; repaint=ทาสีใหม่; touch up paint=เก็บสี; crack in wall=ผนังร้าว; cracked tile=กระเบื้องแตก; " +
  "chipped=บิ่น; scratch=รอยขีดข่วน; stain=คราบ; tile=กระเบื้อง; mortar / cement fill=เติมปูน; plaster=ฉาบ; mirror door (wardrobe)=บานกระจกเงา; door leaf / cabinet front=หน้าบาน; door frame=วงกบ; " +
  "hinge=บานพับ; lock=กุญแจล็อก; handle=มือจับ; socket=เต้ารับ; switch=สวิตช์; blank plate=หน้ากากเปล่า; sticker=สติกเกอร์; test (system not yet tested)=ทดสอบ; not installed=ยังไม่ติดตั้ง; " +
  "finish / touch-up work=เก็บงาน; leak=รั่วซึม; waterproofing=กันซึม; drain=ท่อระบายน้ำ; floor drain=ตะแกรงระบายน้ำ; gypsum board=ยิปซัม; hole=รู; seal hole=ปิดรู; railing=ราวระเบียง.";
// What the crews write, for reading in English (their spellings vary); without it a floor drain came back as "gutter" or "socket".
const CREW_EN = " floor drain=ฟอเดน or ฟอร์เดน or เฟอร์เดน or ฟอร์เรน or ฟอเดช or โฟเดน; toilet=ชักโครก; slope=สโลป; no slope to the drain=ไม่สโลป; vanity cabinet=ตู้อ่าง; cabinet assembled=ประกอบตู้เรียบร้อย; mortar around=เก๊า or เกา or เก๊าท์; cement debris=ขี้ปูน; loose tile=กระเบื้องร่อน; done=เรียบร้อย.";
const prompt = (to) => "You translate short defect notes written by inspectors in a Thai condominium construction handover app, for the site team to read. " +
  `Translate each note to ${to === "en" ? "English" : "Thai"}, the way a Thai site engineer or foreman would write it: short, natural, site wording, not a literal word-by-word translation. ` +
  "If a note mixes Thai and English, translate only the foreign parts into the target language and keep the parts already in the target language natural and intact. " +
  "Notes are often terse or broken English: 'Need grout' means the grout still has to be done (ต้องยาแนว), 'Need mirror doors' means the mirror doors still have to be fitted (ต้องติดบานกระจกเงา), 'No have lock' means the lock is missing. " +
  (to === "en" ? "Site vocabulary (use the English side; no Thai letter may be left in the reply): " : "Thai site vocabulary (always use the Thai word, never leave the English word in a Thai sentence): ") + GLOSSARY + (to === "en" ? CREW_EN : "") + " Keep numbers, unit numbers and brand names. Reply with only a JSON array of strings, same order and length as the input.";
async function ask(env, to, texts) {
  const r = await env.AI.run(MODEL, { messages: [{ role: "system", content: prompt(to) }, { role: "user", content: JSON.stringify(texts) }], max_tokens: 2000, temperature: 0 });
  let out = r?.response;
  if (typeof out === "string") try { out = JSON.parse(out.match(/\[[\s\S]*\]/)[0]); } catch { return null; }
  return Array.isArray(out) && out.length === texts.length && out.every((x) => typeof x === "string" && x.trim()) ? out.map((x) => x.trim().slice(0, 2 * LEN)) : null;
}
// English must come back without Thai letters. A part the model gets wrong is asked again in halves, so one bad note
// does not leave its neighbours untranslated. When the model itself is down, nothing is asked again.
async function askAll(env, to, part, used) {
  let out; try { out = await ask(env, to, part); used.n += part.length; } catch (e) { console.error("translate", e && e.message); return part.map(() => null); }
  const bad = (x) => to === "en" && /[\u0e00-\u0e7f]/.test(x);
  if (out && !out.some(bad)) return out;
  if (part.length === 1) return [null];
  const h = part.length >> 1; return [...await askAll(env, to, part.slice(0, h), used), ...await askAll(env, to, part.slice(h), used)];
}
export async function onRequestPost({ request, env, user }) {
  let b; try { b = JSON.parse(await request.text()); } catch { return json({ error: "bad body" }, 400); }
  const to = b?.to, texts = b?.texts;
  if ((to !== "en" && to !== "th") || !Array.isArray(texts) || !texts.length || texts.length > MAX || !texts.every((t) => typeof t === "string" && t.trim() && t.length <= LEN)) return json({ error: "bad body" }, 400);
  const key = (t) => to + "\n" + t, got = new Map();
  // A person's correction of one translation (set) replaces the cached one for everyone; read-only accounts cannot.
  if (b.set != null) {
    if (user?.ro) return json({ error: "read only" }, 403);
    const v = typeof b.set === "string" ? b.set.trim() : "";
    if (texts.length !== 1 || !v || v.length > 2 * LEN) return json({ error: "bad body" }, 400);
    await env.DB.prepare("INSERT OR REPLACE INTO tr (k,out,at) VALUES (?,?,?)").bind(key(texts[0]), v, Date.now()).run();
    return json({ out: [v] });
  }
  const rows = await env.DB.prepare(`SELECT k,out FROM tr WHERE k IN (${texts.map(() => "?").join(",")})`).bind(...texts.map(key)).all();
  for (const r of rows.results) got.set(r.k, r.out);
  const miss = [...new Set(texts.filter((t) => !got.has(key(t))))];
  if (miss.length && env.AI) for (let i = 0; i < miss.length; i += CHUNK) {
    const part = miss.slice(i, i + CHUNK);
    const used = { n: 0 }, out = await askAll(env, to, part, used), done = part.map((t, j) => [t, out[j]]).filter(([, x]) => x), at = Date.now();
    if (used.n) await bumpAIUsage(env, Math.max(10, used.n * 4), 0, 1);
    if (!done.length) continue;
    await env.DB.batch(done.map(([t, x]) => env.DB.prepare("INSERT OR REPLACE INTO tr (k,out,at) VALUES (?,?,?)").bind(key(t), x, at)));
    for (const [t, x] of done) got.set(key(t), x);
  }
  return json({ out: texts.map((t) => got.get(key(t)) ?? null) });
}
