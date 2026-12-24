import rawhtml from "../public/index.html";
import rawloginHtml from "../public/login.html";
import rawcrewHtml from "../public/crew.html";
import { browserCrew, crewAccounts } from "../functions/api/crew-web.js";
import rawliffHtml from "../public/liff.html";
import { tgHook, tgAdm } from "../functions/api/crewtg.js";
import units from "../public/units.json";
import logo from "../public/gs-logo-gold.png";
import logoDark from "../public/gs-logo.png";
import fav from "../public/favicon.png";
import fDm from "../public/fonts/dmsans.woff2";
import fTh4 from "../public/fonts/ibmplexsansthai-400.woff2";
import fTh6 from "../public/fonts/ibmplexsansthai-600.woff2";
import fTh7 from "../public/fonts/ibmplexsansthai-700.woff2";
const fonts = { "dmsans.woff2": fDm, "plexthai-400.woff2": fTh4, "plexthai-600.woff2": fTh6, "plexthai-700.woff2": fTh7 };
import touch from "../public/apple-touch-icon.png";
// /crew installs as its own app ("GS ช่าง"), next to CS on the same site: its manifest is scoped to /crew (owner 2026-12-21).
import crew192 from "../public/crew-192.png";
import crew512 from "../public/crew-512.png";
import crewTouch from "../public/crew-touch.png";
// CS installs as an app too; without a manifest Chrome keeps its title and address bar on top (owner 2026-12-22 "แถบ title").
import cs192 from "../public/cs-192.png";
import cs512 from "../public/cs-512.png";
// Android paints an installed app's bottom gesture bar with the manifest colour, and a manifest has no dark variant (owner 2026-12-22 "แก้แถบขาวการล่าง").
// So each page keeps its theme in the gsTone cookie and the manifest answers in that colour, at one URL so the installed app still updates.
// The crew app's icon is named in the language that phone picked (gsLang, written by the page).
const manifest = (request, base) => {
  if (base.en && /(?:^|;\s*)gsLang=en(?:;|$)/.test(request.headers.get("cookie") || "")) base = { ...base, ...base.en, lang: "en" };
  const c = /(?:^|;\s*)gsTone=dark(?:;|$)/.test(request.headers.get("cookie") || "") ? "#0f0f0e" : "#f7f5f1";
  return new Response(JSON.stringify({ ...base, en: undefined, background_color: c, theme_color: c }), { headers: { "content-type": "application/manifest+json", "cache-control": "private, no-cache", vary: "cookie" } });
};
const csManifest = { id: "/", name: "Grand Solaire CS", short_name: "GS CS", lang: "th", start_url: "/", scope: "/", display: "standalone",
  icons: [{ src: "/cs-192.png", sizes: "192x192", type: "image/png", purpose: "any" }, { src: "/cs-512.png", sizes: "512x512", type: "image/png", purpose: "any" }, { src: "/cs-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
const crewIcons = { "/cs-192.png": cs192, "/cs-512.png": cs512, "/crew-192.png": crew192, "/crew-512.png": crew512, "/crew-touch.png": crewTouch };
const crewManifest = { id: "/crew", name: "GS ช่าง · Grand Solaire", short_name: "GS ช่าง", lang: "th", en: { name: "GS Crew · Grand Solaire", short_name: "GS Crew" }, start_url: "/crew", scope: "/crew", display: "standalone",
  icons: [{ src: "/crew-192.png", sizes: "192x192", type: "image/png", purpose: "any" }, { src: "/crew-512.png", sizes: "512x512", type: "image/png", purpose: "any" }, { src: "/crew-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
import sw from "../public/sw.txt";
const img = (b, t) => new Response(b, { headers: { "content-type": t, "cache-control": "public, max-age=604800" } });
import { onRequestGet as sync } from "../functions/api/sync.js";
import * as doc from "../functions/api/doc/[[path]].js";
import { onRequestPost as upload, onPromote, onUnstage } from "../functions/api/upload.js";
import { onRequestGet as audit } from "../functions/api/audit.js";
import { onRequestPost as docno } from "../functions/api/docno.js";
import { onRequestGet as blob } from "../functions/api/blob/[id].js";
import * as thumb from "../functions/api/thumb/[id].js";
import { json, adminOnly } from "../functions/api/_shared.js";
import profile from "../public/profile.txt";
import oldcss from "../public/oldcss.txt";
const inHead = (page, add) => page.replace("</head>", () => add + "</head>"), withProfile = page => inHead(page, oldcss + profile);
const html = withProfile(rawhtml), liffHtml = withProfile(rawliffHtml), crewHtml = withProfile(rawcrewHtml), loginHtml = inHead(rawloginHtml, oldcss);
import { tryHtml } from "./try.js";
import { faces } from "../functions/api/faces.js";
import { crew, csPeople, saveAvatar } from "../functions/api/crew.js";
import { authenticate, login, logout, me, changeName, changePassword } from "../functions/api/auth.js";
import * as users from "../functions/api/users.js";
import { onRequestPost as translate } from "../functions/api/translate.js";
import * as ai from "../functions/api/ai.js";
import { onRequestPost as zip } from "../functions/api/zip.js";
export { Hub } from "./hub.js";
// /crew is its own page (public/crew.html, owner 2026-12-21 "ให้สร้างใหม่เลย"): it shares only the server API with LIFF.
const hub = (env) => env.HUB.get(env.HUB.idFromName("all"));

// Pages change only on deploy: the browser revalidates each time (no-cache) and gets a 304 while its ETag still matches.
// Cloudflare weakens the ETag (W/) when it compresses the response, so the comparison ignores W/.
const tags = new Map();
const tagOf = (body) => { let t = tags.get(body); if (!t) { let h = 2166136261; for (let i = 0; i < body.length; i++) h = Math.imul(h ^ body.charCodeAt(i), 16777619); t = `"${(h >>> 0).toString(36)}${body.length.toString(36)}"`; tags.set(body, t); } return t; };
const page = (request, body, type, extra) => {
  const etag = tagOf(body), headers = { "content-type": type, "cache-control": "no-cache", "x-content-type-options": "nosniff", etag, ...extra };
  const seen = (request.headers.get("if-none-match") || "").split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
  return seen ? new Response(null, { status: 304, headers }) : new Response(body, { headers });
};
// The app page carries its own build tag (__GSV__); /api/ver tells an open or cached page that a newer build is live so it reloads itself.
let APP;
let TRY;
const app = () => APP ??= (() => { const v = tagOf(html).slice(1, -1); return { v, html: html.replace("__GSV__", v) }; })();

// Tests only (CREW_TEST): live D1 refuses a query with more than 100 bound values, the local one does not. The test
// server refuses them too, so such a query fails in tests instead of in the contractor app (2026-12-19 outage).
const strictD1 = (db) => ({ batch: (l) => db.batch(l), exec: (q) => db.exec(q), prepare(sql) {
  const st = db.prepare(sql), bind = st.bind.bind(st);
  st.bind = (...a) => { if (a.length > 100) throw new Error(`D1 allows 100 bound values per query, got ${a.length}`); return bind(...a); };
  return st;
} });
export default {
  async fetch(request, env, ctx) {
    if (env.CREW_TEST === "1" && env.DB && !env.DB.strict) env = Object.assign(Object.create(env), { DB: Object.assign(strictD1(env.DB), { strict: true }) });
    const url = new URL(request.url), p = url.pathname, m = request.method;
    try {
      if (p === "/gs-logo-gold.png") return img(logo, "image/png");
      if (p === "/gs-logo.png") return img(logoDark, "image/png");
      if (p === "/favicon.png" || p === "/favicon.ico") return img(fav, "image/png");
      if (p.startsWith("/fonts/") && Object.hasOwn(fonts, p.slice(7))) return img(fonts[p.slice(7)], "font/woff2");
      if (p === "/apple-touch-icon.png") return img(touch, "image/png");
      if (Object.hasOwn(crewIcons, p)) return img(crewIcons[p], "image/png");
      if (p === "/crew.webmanifest") return manifest(request, crewManifest);
      if (p === "/cs.webmanifest") return manifest(request, csManifest);
      if (p === "/sw.js") return page(request, sw, "text/javascript; charset=utf-8");
      if (p === "/api/ver") return new Response(JSON.stringify({ v: app().v }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
      if (p === "/api/login" && m === "POST") return await login(request, env);
      if (p === "/api/logout" && m === "POST") return await logout(request, env);
      const poke = () => ctx.waitUntil(hub(env).fetch("https://hub/poke", {method:"POST"}).catch(() => {}));
      // The contractor site moved to its own address (owner 2026-12-21 "เด้งไปที่ใหม่"); the gs-crew worker forwards to here with its own host.
      if ((p === "/crew" || p === "/crew/") && url.hostname === "cs.aehome.workers.dev") return Response.redirect("https://gs-crew.aehome.workers.dev/crew", 302);
      if (p === "/crew" || p === "/crew/") return page(request, crewHtml, "text/html; charset=utf-8", {
        "content-security-policy": "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob: data: https://profile.line-scdn.net; connect-src 'self' wss://" + url.host + "; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        "referrer-policy": "no-referrer"
      });
      if (p.startsWith("/api/crew-web/")) return await browserCrew(request,env,p.slice("/api/crew-web/".length),units,poke,pr=>ctx.waitUntil(pr),r=>hub(env).fetch(r));
      // The contractor app signs in with LINE, not with a CS account (see functions/api/crew.js).
      if (p === "/liff") return page(request, liffHtml.replace("__CFG__", JSON.stringify({ liff: env.LIFF_ID || "", test: env.CREW_TEST === "1" })), "text/html; charset=utf-8");
      if (p.startsWith("/api/crew/")) return await crew(request, env, p, units, () => ctx.waitUntil(hub(env).fetch("https://hub/poke", { method: "POST" }).catch(() => {})), (pr) => ctx.waitUntil(pr), (req) => hub(env).fetch(req));
      if (p === "/api/tghook" && request.method === "POST") return await tgHook(request, env, () => ctx.waitUntil(hub(env).fetch("https://hub/poke", { method: "POST" }).catch(() => {})));
      const user = await authenticate(request, env);
      if (p === "/" || p === "/index.html") return page(request, user ? app().html : loginHtml, "text/html; charset=utf-8", user ? { "x-gs-page": "app" } : {});
      // The room check trial: admins only, nothing it does is saved (src/try.js).
      if (p === "/try") return !user ? page(request, loginHtml, "text/html; charset=utf-8") : user.admin && !user.must ? page(request, TRY ??= tryHtml(app().html), "text/html; charset=utf-8") : Response.redirect(url.origin + "/", 302);
      if (!user) return json({ error: "auth" }, 401);
      // Until a new password is chosen, only /api/me and /api/password answer (logout is handled above).
      if (user.must && p !== "/api/me" && p !== "/api/password") return json({ error: "pwchange" }, 403);
      if (p === "/units.json") return page(request, units, "application/json");
      if (p.startsWith("/plans/")) {
        const k = p.slice(7); if (!/^[\w.-]+\.webp$/.test(k)) return new Response("Not found", { status: 404 });
        if (m === "GET") { const o = await env.PHOTOS.get("plans/" + k); return o ? new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "image/webp", "cache-control": "private, max-age=86400" } }) : new Response("Not found", { status: 404 }); }
        // Admins replace or remove a plan picture; the type or floor itself is untouched.
        if (!user.admin) return json({ error: "admin only" }, 403);
        if (m === "DELETE") { await env.PHOTOS.delete("plans/" + k); return json({ ok: true }); }
        if (m === "PUT") {
          const type = (request.headers.get("content-type") || "").split(";")[0].trim();
          if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return json({ error: "images only" }, 415);
          const buf = await request.arrayBuffer();
          if (!buf.byteLength || buf.byteLength > 8 * 1024 * 1024) return json({ error: "size" }, 413);
          await env.PHOTOS.put("plans/" + k, buf, { httpMetadata: { contentType: type } }); return json({ ok: true });
        }
      }
      if (p === "/api/faces" && m === "GET") return await faces(request, env);
      if (p === "/api/people" && m === "GET") return await csPeople(env,units,user);
      if (p === "/api/avatar" && m === "POST") return await saveAvatar(request,env,"cs:"+user.id,poke);
      // A read-only account may look at everything but change nothing; it can still change its own name and password, print (doc numbers) and download photos (zip).
      if (user.ro && m !== "GET" && p !== "/api/password" && p !== "/api/name" && p !== "/api/docno" && p !== "/api/tr" && p !== "/api/zip") return json({ error: "read only" }, 403);
      if (p === "/api/me" && m === "GET") return me({ user });
      if (p === "/api/name" && m === "POST") return await changeName({ request, env, user });
      if (p === "/api/password" && m === "POST") return await changePassword({ request, env, user });
      if (p === "/api/crew-accounts") return await crewAccounts(request,env,user,poke);
      if (p === "/api/users" || p.startsWith("/api/users/")) {
        if (!user.admin) return json({ error: "admin only" }, 403);
        if (p === "/api/users" && m === "GET") return await users.onRequestGet({ env });
        if (m === "PUT" && p.length > 11) return await users.onRequestPut({ request, env, user, params: { id: decodeURIComponent(p.slice(11)) } });
      }
      // Admins pick the Telegram chats that get contractor join requests (functions/api/crewtg.js).
      if (p === "/api/tgadm" || p.startsWith("/api/tgadm/")) return user.admin ? await tgAdm(request, env, p) : json({ error: "admin only" }, 403);
      if (p === "/api/live") return request.headers.get("upgrade") === "websocket" ? hub(env).fetch(request) : json({ error: "websocket only" }, 426);
      if (p === "/api/sync" && m === "GET") return await sync({ request, env });
      if (p === "/api/audit" && m === "GET") return await audit({ request, env });
      if (p === "/api/docno" && m === "POST") return await docno({ request, env, user });
      if (p === "/api/tr" && m === "POST") return await translate({ request, env, user });
      if (p === "/api/ai/quota" && m === "GET") return await ai.onRequestGet({ env });
      if (p === "/api/ai/scan" && m === "POST") return await ai.onRequestPost({ request, env, user });
      if (p === "/api/zip" && m === "POST") return await zip({ request, env, ctx });
      if (p === "/api/upload" && m === "POST") return await upload({ request, env, user });
      if (p === "/api/promote" && m === "POST") return await onPromote({ request, env, user });
      if (p.startsWith("/api/stage/") && m === "DELETE") return await onUnstage({ env, id: p.slice(11) });
      if (p.startsWith("/api/blob/") && m === "GET") return await blob({ request, env, params: { id: p.slice(10) } });
      if (p.startsWith("/api/thumb/") && (m === "GET" || m === "PUT")) return await (m === "GET" ? thumb.onRequestGet : thumb.onRequestPut)({ request, env, params: { id: p.slice(11) } });
      if (p.startsWith("/api/doc/")) {
        const path = p.slice(9).split("/").map(decodeURIComponent);
        const h = { PUT: doc.onRequestPut, PATCH: doc.onRequestPatch, DELETE: doc.onRequestDelete }[m];
        if (h && adminOnly(path[0], path[1], m) && !user.admin) return json({ error: "admin only" }, 403);
        // A saved change tells every open page to pull now (see hub.js).
        if (h) { const r = await h({ request, env, user, params: { path } }); if (r.ok) ctx.waitUntil(hub(env).fetch("https://hub/poke", { method: "POST" }).catch(() => {})); return r; }
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      console.error("ERR", e && e.stack || e);
      return new Response(JSON.stringify({ error: "server" }), { status: 500, headers: { "content-type": "application/json" } });
    }
  }
};
