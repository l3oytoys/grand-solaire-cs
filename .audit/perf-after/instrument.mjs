// Adds timing hooks to a copy of public/index.html. Fails loudly when a hook point is missing.
// window.__R: [start, ms, skipped] per render() call (skipped = called while an emit was running, so deferred).
// window.__fullMap(): redraw the whole map, ignoring any per-floor cache (to compare against an incremental update).
// window.__E: [start, ms, changedCols, docs, first] per sync emit.  window.__LIVE: after-paint time of the first render with synced data.
import fs from "node:fs";
const f = process.argv[2]; let s = fs.readFileSync(f, "utf8");
const rep = (a, b) => { if (!s.includes(a)) throw new Error("hook point missing: " + a); s = s.replace(a, b); };
rep("function render(){", "window.__fullMap=()=>{const m=document.getElementById('map');m._fl=null;renderMap()};function render(){const __e=EMITTING,__t=performance.now();__render();(window.__R||=[]).push([__t,performance.now()-__t,__e]);if(!__e&&SYNCED&&!window.__LP){window.__LP=1;requestAnimationFrame(()=>setTimeout(()=>window.__LIVE=performance.now()))}}function __render(){");
rep("LAST=r.now;const first=!SYNCED;SYNCED=true;emit(first?null:ch);", "LAST=r.now;const first=!SYNCED;SYNCED=true;const __t=performance.now();emit(first?null:ch);(window.__E||=[]).push([__t,performance.now()-__t,ch.size,r.docs.length,first]);");
fs.writeFileSync(f, s);
