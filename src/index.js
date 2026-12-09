import html from "../public/index.html";
import units from "../public/units.json.txt";
import logo from "../public/gs-logo.jpg";
import fav from "../public/favicon.png";
import touch from "../public/apple-touch-icon.png";
const img = (b, t) => new Response(b, { headers: { "content-type": t, "cache-control": "public, max-age=604800" } });
import { onRequestGet as sync } from "../functions/api/sync.js";
import * as doc from "../functions/api/doc/[[path]].js";
import { onRequestPost as upload } from "../functions/api/upload.js";
import { onRequestGet as audit } from "../functions/api/audit.js";
import { onRequestGet as blob } from "../functions/api/blob/[id].js";

const page = (body, type) => new Response(body, { headers: { "content-type": type, "cache-control": "no-cache", "x-content-type-options": "nosniff" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url), p = url.pathname, m = request.method;
    try {
      if (p === "/" || p === "/index.html") return page(html, "text/html; charset=utf-8");
      if (p === "/gs-logo.jpg") return img(logo, "image/jpeg");
      if (p === "/favicon.png" || p === "/favicon.ico") return img(fav, "image/png");
      if (p === "/apple-touch-icon.png") return img(touch, "image/png");
      if (p === "/units.json") return page(units, "application/json");
      if (p.startsWith("/plans/") && m === "GET") { const k = p.slice(7); if (!/^[\w.-]+\.webp$/.test(k)) return new Response("Not found", { status: 404 }); const o = await env.PHOTOS.get("plans/" + k); return o ? img(o.body, "image/webp") : new Response("Not found", { status: 404 }); }
      if (p === "/api/sync" && m === "GET") return await sync({ request, env });
      if (p === "/api/audit" && m === "GET") return await audit({ request, env });
      if (p === "/api/upload" && m === "POST") return await upload({ request, env });
      if (p.startsWith("/api/blob/") && m === "GET") return await blob({ request, env, params: { id: p.slice(10) } });
      if (p.startsWith("/api/doc/")) {
        const path = p.slice(9).split("/").map(decodeURIComponent);
        const h = { PUT: doc.onRequestPut, PATCH: doc.onRequestPatch, DELETE: doc.onRequestDelete }[m];
        if (h) return await h({ request, env, params: { path } });
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      console.error("ERR", e && e.stack || e);
      return new Response(JSON.stringify({ error: "server" }), { status: 500, headers: { "content-type": "application/json" } });
    }
  }
};
