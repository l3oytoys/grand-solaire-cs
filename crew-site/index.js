// Only these paths reach the cs worker; every other path (the CS app, its API, /liff) goes to /crew.
// The request keeps this site's URL, so the crew cookie, its same-origin check and the page's CSP name this host.
const FILES = new Set(["/crew", "/crew/", "/crew.webmanifest", "/crew-192.png", "/crew-512.png", "/crew-touch.png", "/favicon.png", "/gs-logo.png", "/gs-logo-gold.png"]);
const allowed = (p) => FILES.has(p) || p.startsWith("/api/crew-web/") || /^\/fonts\/[\w.-]+\.woff2$/.test(p);
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!allowed(url.pathname)) return Response.redirect(url.origin + "/crew", 302);
    return env.CS.fetch(request);
  }
};
