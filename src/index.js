import html from "../public/index.html";
import loginHtml from "../public/login.html";
import units from "../public/units.json";
import logo from "../public/gs-logo.jpg";
import fav from "../public/favicon.png";
import touch from "../public/apple-touch-icon.png";
const img = (b, t) => new Response(b, { headers: { "content-type": t, "cache-control": "public, max-age=604800" } });
import { onRequestGet as sync } from "../functions/api/sync.js";
import * as doc from "../functions/api/doc/[[path]].js";
import { onRequestPost as upload } from "../functions/api/upload.js";
import { onRequestGet as audit } from "../functions/api/audit.js";
import { onRequestGet as blob } from "../functions/api/blob/[id].js";
import { json } from "../functions/api/_shared.js";
import { authenticate, login, logout, me, changePassword } from "../functions/api/auth.js";
import * as users from "../functions/api/users.js";

const etagOf = (s, tag) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return `"${tag}-${s.length.toString(36)}-${(h >>> 0).toString(36)}"`; };
const E_APP = etagOf(html, "a"), E_LOG = etagOf(loginHtml, "l"), E_UNITS = etagOf(units, "u");
const page = (request, body, type, etag, vary) => {
  const headers = { "content-type": type, "cache-control": "private, no-cache", "x-content-type-options": "nosniff", etag, ...(vary ? { vary: "Cookie" } : {}) };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(body, { headers });
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url), p = url.pathname, m = request.method;
    try {
      if (p === "/gs-logo.jpg") return img(logo, "image/jpeg");
      if (p === "/favicon.png" || p === "/favicon.ico") return img(fav, "image/png");
      if (p === "/apple-touch-icon.png") return img(touch, "image/png");
      if (p === "/api/login" && m === "POST") return await login(request, env);
      if (p === "/api/logout" && m === "POST") return await logout(request, env);
      const user = await authenticate(request, env);
      if (p === "/" || p === "/index.html") return page(request, user ? html : loginHtml, "text/html; charset=utf-8", user ? E_APP : E_LOG, true);
      if (!user) return json({ error: "auth" }, 401);
      if (p === "/units.json") return page(request, units, "application/json", E_UNITS, false);
      if (p.startsWith("/plans/") && m === "GET") { const k = p.slice(7); if (!/^[\w.-]+\.webp$/.test(k)) return new Response("Not found", { status: 404 }); const o = await env.PHOTOS.get("plans/" + k); return o ? img(o.body, "image/webp") : new Response("Not found", { status: 404 }); }
      if (p === "/api/me" && m === "GET") return me({ user });
      if (p === "/api/password" && m === "POST") return await changePassword({ request, env, user });
      if (p === "/api/users" || p.startsWith("/api/users/")) {
        if (!user.admin) return json({ error: "admin only" }, 403);
        if (p === "/api/users" && m === "GET") return await users.onRequestGet({ env });
        if (m === "PUT" && p.length > 11) return await users.onRequestPut({ request, env, user, params: { id: decodeURIComponent(p.slice(11)) } });
      }
      if (p === "/api/sync" && m === "GET") return await sync({ request, env });
      if (p === "/api/audit" && m === "GET") return await audit({ request, env });
      if (p === "/api/upload" && m === "POST") return await upload({ request, env });
      if (p.startsWith("/api/blob/") && m === "GET") return await blob({ request, env, params: { id: p.slice(10) } });
      if (p.startsWith("/api/doc/")) {
        const path = p.slice(9).split("/").map(decodeURIComponent);
        const h = { PUT: doc.onRequestPut, PATCH: doc.onRequestPatch, DELETE: doc.onRequestDelete }[m];
        if (h) return await h({ request, env, user, params: { path } });
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      console.error("ERR", e && e.stack || e);
      return new Response(JSON.stringify({ error: "server" }), { status: 500, headers: { "content-type": "application/json" } });
    }
  }
};
