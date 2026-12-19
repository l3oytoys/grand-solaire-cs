import { json } from "./_shared.js";

// Daily free Workers AI allocation resets at 00:00 UTC (07:00 Bangkok time).
// Usage beyond the free allocation continues uninterrupted at $0.011 / 1,000 Neurons.
const FREE_NEURONS = 10000;
const PER_PHOTO = 15;
const USD_PER_1K = 0.011;
const THB_PER_USD = 35;
const THB_PER_1K = Math.round(USD_PER_1K * THB_PER_USD * 1000) / 1000; // 0.385 THB / 1,000 Neurons
const MAX_BATCH = 6;
const MAX_DATA_URL = 320000;
const MODELS = [
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
  "@cf/meta/llama-4-scout-17b-16e-instruct",
];

const utcDay = () => new Date().toISOString().slice(0, 10);
const neuronsToThb = (n) => Math.round(Math.max(0, n) * (THB_PER_1K / 1000) * 10000) / 10000;
const nextResetAt = () => {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0);
};

export async function bumpAIUsage(env, neurons, scans = 0, trCalls = 0) {
  if (!env.DB || (!neurons && !scans && !trCalls)) return;
  try {
    await env.DB.prepare(
      "INSERT INTO ai_usage (day, neurons, scans, tr_calls, at) VALUES (?,?,?,?,?) " +
      "ON CONFLICT(day) DO UPDATE SET neurons=neurons+excluded.neurons, scans=scans+excluded.scans, tr_calls=tr_calls+excluded.tr_calls, at=excluded.at"
    ).bind(utcDay(), Math.max(0, Math.round(neurons)), scans, trCalls, Date.now()).run();
  } catch (e) {
    // Best-effort tracking so a missing table never blocks AI features.
    console.error("ai_usage bump", e && e.message);
  }
}

export async function readQuota(env) {
  const day = utcDay();
  const monthPrefix = day.slice(0, 7) + "-%";
  let row = null;
  let mo = null;
  try {
    row = await env.DB.prepare("SELECT neurons, scans, tr_calls FROM ai_usage WHERE day=?").bind(day).first();
    mo = await env.DB.prepare(
      "SELECT COALESCE(SUM(CASE WHEN neurons > ? THEN neurons - ? ELSE 0 END), 0) AS over_n FROM ai_usage WHERE day LIKE ?"
    ).bind(FREE_NEURONS, FREE_NEURONS, monthPrefix).first();
  } catch {}
  const used = Number(row?.neurons || 0);
  const left = Math.max(0, FREE_NEURONS - used);
  const over = Math.max(0, used - FREE_NEURONS);
  const monthOver = Number(mo?.over_n || 0);
  return {
    day,
    used,
    limit: FREE_NEURONS,
    left,
    over,
    perPhoto: PER_PHOTO,
    photosLeft: Math.floor(left / PER_PHOTO),
    scans: Number(row?.scans || 0),
    trCalls: Number(row?.tr_calls || 0),
    thbToday: neuronsToThb(over),
    monthOver,
    thbMonth: neuronsToThb(monthOver),
    thbPer1k: THB_PER_1K,
    allowOver: true,
    resetAt: nextResetAt(),
    hasAI: !!env.AI,
  };
}

export async function onRequestGet({ env }) {
  return json(await readQuota(env));
}

// Room number only: the shortest prompt and answer (most of the cost was an item list and a Thai hint per photo).
function buildPrompt(floor) {
  return "Read the condo unit number on a door sign, sticker or handwriting in this photo. " +
    (floor ? `The photo was taken on floor ${floor}; if only the last 2 digits show, put ${floor} in front. ` : "") +
    'Reply JSON only: {"room":"433"} (digits, optional S) or {"room":null} if no unit number is clearly readable.';
}

function parseResult(raw) {
  const s = typeof raw === "string" ? raw : JSON.stringify(raw || "");
  const m = s.match(/\{[\s\S]*?\}/);
  try {
    const o = m ? JSON.parse(m[0]) : {};
    const room = typeof o.room === "string" ? o.room.trim().toUpperCase().replace(/[^0-9S-]/g, "").slice(0, 12) || null : null;
    return { door: !!room, room, item: null, hint: "" };
  } catch {
    return { door: false, room: null, item: null, hint: "" };
  }
}

async function runVision(env, model, sysPrompt, dataUrl) {
  const r = await env.AI.run(model, {
    messages: [
      { role: "system", content: sysPrompt },
      {
        role: "user",
        content: [
          { type: "text", text: "Unit number?" },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
    max_tokens: 24,
    temperature: 0,
  });
  const txt = r?.response ?? r?.choices?.[0]?.message?.content ?? "";
  return typeof txt === "string" ? txt : JSON.stringify(txt);
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = JSON.parse(await request.text()); } catch { return json({ error: "bad body" }, 400); }
  const photos = Array.isArray(b?.photos) ? b.photos : [];
  if (!photos.length || photos.length > MAX_BATCH) return json({ error: "bad batch" }, 400);
  for (const p of photos) {
    if (!p || typeof p.dataUrl !== "string" || p.dataUrl.length > MAX_DATA_URL || !/^data:image\/(jpeg|png|webp);base64,/.test(p.dataUrl)) {
      return json({ error: "bad photo" }, 400);
    }
  }
  if (!env.AI) {
    return json({
      results: photos.map((p) => ({ i: p.i, door: false, room: null, item: null, hint: "", err: "no_ai" })),
      quota: await readQuota(env),
      model: null,
    });
  }

  const floor = Number.isInteger(b?.floor) && b.floor >= 1 && b.floor <= 80 ? b.floor : null;
  const sysPrompt = buildPrompt(floor);

  let chosenModel = null;
  let scanned = 0;

  async function scanOne(p) {
    const tryList = chosenModel ? [chosenModel, ...MODELS.filter((m) => m !== chosenModel)] : MODELS;
    let lastErr = "";
    for (const m of tryList) {
      try {
        const txt = await runVision(env, m, sysPrompt, p.dataUrl);
        if (txt) {
          chosenModel = m;
          scanned++;
          return { i: p.i, ...parseResult(txt) };
        }
      } catch (e) {
        lastErr = String(e && e.message || e).slice(0, 120);
        console.error("ai scan", m, lastErr);
      }
    }
    return { i: p.i, door: false, room: null, item: null, hint: "", err: lastErr || "scan_failed" };
  }

  // Run up to 3 vision calls concurrently to stay fast without hitting rate limits.
  const results = new Array(photos.length);
  for (let start = 0; start < photos.length; start += 3) {
    const slice = photos.slice(start, start + 3);
    const out = await Promise.all(slice.map(scanOne));
    out.forEach((res, j) => { results[start + j] = res; });
  }

  if (scanned > 0) await bumpAIUsage(env, scanned * PER_PHOTO, scanned, 0);
  return json({ results, quota: await readQuota(env), model: chosenModel });
}
