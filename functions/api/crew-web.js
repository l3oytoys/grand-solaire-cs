// Separate login, cookie, credentials and sessions. Only team membership is shared with LINE.
import { json } from "./_shared.js";
import { hashPassword, verifyPassword, ID_RE, PW_MAX } from "./auth.js";
import { crew } from "./crew.js";
import { people, renameMember } from "./crew-people.js";
import { tgAdm } from "./crewtg.js";

const COOKIE = "__Host-gscrew", age = 30 * 86400;
const hex = a => [...new Uint8Array(a)].map(b => b.toString(16).padStart(2, "0")).join("");
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const digest = v => crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)).then(hex);
const string = v => typeof v === "string" ? v : "";
const dummy = "pbkdf2$100000$" + btoa("\0".repeat(16)) + "$" + btoa("\0".repeat(32));
const invalid = () => json({ error: "invalid" }, 401);
const reply = (body, token = "", temporary = false) => {
  const r = json(body);
  r.headers.set("set-cookie", `${COOKIE}=${token}; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=${token ? temporary ? 900 : age : 0}`);
  return r;
};
function sameSite(request) {
  const origin = request.headers.get("origin");
  return (!origin || origin === new URL(request.url).origin) && request.headers.get("sec-fetch-site") !== "cross-site";
}
const bodyOf = async r => (await r.json().catch(() => null)) || {};
const isPassword = pw => pw.trim().length >= 8 && pw.length <= PW_MAX;
const accounts = "SELECT a.*,d.data FROM crew_accounts a JOIN docs d ON d.col='crew' AND d.id=a.member AND d.del=0";

// Only reached from the CS admin router. Never include login secrets in synced docs or audit.
export async function crewAccounts(request, env, admin, poke) {
  if (!admin.admin || !sameSite(request)) return json({ error: "forbidden" }, 403);
  const db = env.DB, sql = q => db.prepare(q);
  if (request.method === "GET") {
    const rows = await sql("SELECT login,member,must FROM crew_accounts a JOIN docs d ON d.col='crew' AND d.id=a.member AND d.del=0 ORDER BY login").all();
    return json({ accounts: rows.results });
  }
  if (request.method !== "POST" || !request.headers.get("content-type")?.startsWith("application/json")) return json({error:"bad"},400);
  const b = await bodyOf(request), login = string(b.login).trim().toLowerCase(), pw = string(b.pw);
  // Change an ID (owner 2026-12-21 "ต้องแก้ id ให้ได้ด้วย ทั้ง cs และ crew"): sessions stay, the password stays.
  if (b.rename) {
    if (!ID_RE.test(login)) return json({error:"input"},400);
    const member = string(b.member), old = await sql("SELECT login FROM crew_accounts WHERE member=?").bind(member).first();
    if (!old) return json({error:"missing"},404);
    if (!await renameLogin(db, member, login, Date.now(), admin.who)) return json({error:"duplicate"},409);
    poke();return json({ok:true});
  }
  if (!ID_RE.test(login) || !isPassword(pw) || pw.toLowerCase() === login) return json({error:"input"},400);
  const now = Date.now();
  if (b.reset) {
    const a = await sql(accounts + " WHERE login=? AND member=?").bind(login, string(b.member)).first();
    if (!a) return json({error:"missing"},404);
    const [r] = await db.batch([
      sql("UPDATE crew_accounts SET pw=?,must=1,fails=0,locked=0,epoch=epoch+1 WHERE member=? AND epoch=?").bind(await hashPassword(pw),a.member,a.epoch),
      sql("INSERT INTO audit(col,id,op,data,at,who) SELECT 'crew_accounts',?,'reset','{}',?,? WHERE changes()>0").bind(a.member,now,admin.who),
      sql("DELETE FROM crew_sessions WHERE member=? AND epoch<=?").bind(a.member,a.epoch)
    ]);
    return r.meta.changes ? json({ok:true}) : json({error:"busy"},409);
  }
  // A web ID for a contractor who already joined through LINE (owner 2026-12-21, before stopping LINE): the same member,
  // so team, floors, rights and their notes carry over. One ID per member.
  if (b.link) {
    const member = string(b.member);
    if (!/^U[0-9A-Za-z]{2,40}$/.test(member)) return json({error:"input"},400);
    let r;
    try {
      [, r] = await db.batch([
        sql("DELETE FROM crew_accounts WHERE login=? AND NOT EXISTS(SELECT 1 FROM docs WHERE col='crew' AND id=crew_accounts.member AND del=0)").bind(login),
        sql("INSERT INTO crew_accounts(login,member,pw) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM docs WHERE col='crew' AND id=? AND del=0) AND NOT EXISTS(SELECT 1 FROM crew_accounts WHERE member=?)").bind(login,member,await hashPassword(pw),member,member),
        sql("INSERT INTO audit(col,id,op,data,at,who) SELECT 'crew_accounts',?,'link',?,?,? WHERE changes()>0").bind(member,JSON.stringify({login}),now,admin.who)
      ]);
    } catch { return json({error:"duplicate"},409); }
    if (!r.meta.changes) return json({error:"duplicate"},409);
    poke();return json({ok:true,member});
  }
  const name = string(b.name).trim(), tm = string(b.tm);
  const cfg = await sql("SELECT data FROM docs WHERE col='settings' AND id='crews' AND del=0").first();
  if (!name || name.length>40 || /[\x00-\x1f]/.test(name) || !tm || !cfg || !JSON.parse(cfg.data).list?.some(t=>t.k===tm)) return json({error:"team"},400);
  const id = "web_" + random(12), data = JSON.stringify({n:name, pic:"", web:true, tm, ok:true, at:now});
  // A removed login may be reissued with a new member id. Old sessions and history never transfer.
  const [created] = await db.batch([
    sql("INSERT INTO crew_accounts(login,member,pw) VALUES (?,?,?) ON CONFLICT(login) DO UPDATE SET member=excluded.member,pw=excluded.pw,must=1,fails=0,locked=0,epoch=epoch+1 WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='crew' AND id=crew_accounts.member AND del=0)").bind(login,id,await hashPassword(pw)),
    sql("INSERT INTO docs(col,id,data,at) SELECT 'crew',?,?,? WHERE changes()>0").bind(id,data,now),
    sql("INSERT INTO audit(col,id,op,data,at,who) SELECT 'crew',?,'set',?,?,? WHERE changes()>0").bind(id,data,now,admin.who)
  ]);
  if (!created.meta.changes) return json({error:"duplicate"},409);
  poke();
  return json({ok:true,member:id});
}

// A login taken only by an account whose member was removed may be reused, as when creating an account.
async function renameLogin(db, member, login, now, who) {
  try {
    const [, r] = await db.batch([
      db.prepare("DELETE FROM crew_accounts WHERE login=? AND member<>? AND NOT EXISTS(SELECT 1 FROM docs WHERE col='crew' AND id=crew_accounts.member AND del=0)").bind(login, member),
      db.prepare("UPDATE crew_accounts SET login=? WHERE member=?").bind(login, member),
      db.prepare("INSERT INTO audit(col,id,op,data,at,who) SELECT 'crew_accounts',?,'rename',?,?,? WHERE changes()>0").bind(member, JSON.stringify({ login }), now, who)
    ]);
    return r.meta.changes > 0;
  } catch { return false; }
}

async function login(request, db) {
  const b = await bodyOf(request), id = string(b.login).trim().toLowerCase(), pw = string(b.pw);
  if (!ID_RE.test(id) || !pw || pw.length>PW_MAX) return invalid();
  const now = Date.now();
  const row = await db.prepare(`UPDATE crew_accounts SET
    fails=CASE WHEN locked>0 THEN 1 ELSE fails+1 END,
    locked=CASE WHEN locked>0 THEN 0 WHEN fails>=4 THEN ? ELSE 0 END
    WHERE login=? AND locked<=? AND EXISTS(SELECT 1 FROM docs WHERE col='crew' AND id=crew_accounts.member AND del=0)
    RETURNING member,pw,must,epoch`).bind(now+900000,id,now).first();
  if (!await verifyPassword(pw, row?.pw || dummy) || !row) return invalid();
  const t = random(32), h = await digest(t), exp = now + (row.must ? 900 : age)*1000;
  const [,r] = await db.batch([
    db.prepare("UPDATE crew_accounts SET fails=0,locked=0 WHERE member=? AND epoch=?").bind(row.member,row.epoch),
    db.prepare("INSERT INTO crew_sessions(h,member,epoch,exp) SELECT ?,?,?,? WHERE changes()>0").bind(h,row.member,row.epoch,exp),
    db.prepare("DELETE FROM crew_sessions WHERE exp<=?").bind(now)
  ]);
  return r.meta.changes ? reply({must:!!row.must},t,row.must) : invalid();
}

export async function browserCrew(request, env, path, units, poke, wait, hub) {
  const db = env.DB, post = request.method==="POST";
  if (!sameSite(request) || (post && request.headers.get("x-crew-web")!=="1")) return json({error:"origin"},403);
  if (path==="login" && post) return login(request,db);
  const token = (request.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return invalid();
  const h = await digest(token);
  if (path==="logout" && post) {
    await db.prepare("DELETE FROM crew_sessions WHERE h=?").bind(h).run();
    return reply({ok:true});
  }
  const a = await db.prepare(accounts + " JOIN crew_sessions s ON s.member=a.member AND s.epoch=a.epoch WHERE s.h=? AND s.exp>?").bind(h,Date.now()).first();
  if (!a) return invalid();
  const member = JSON.parse(a.data);
  if(!member.ok) return json({error:"inactive"},403);
  if (path==="session" && request.method==="GET") return json({must:!!a.must,name:member.n,id:a.member,login:a.login});
  if (path==="password" && post) {
    const b = await bodyOf(request), pw = string(b.pw);
    // Later on, a change needs the current password. This session stays; every other one ends.
    if (!a.must) {
      if (!isPassword(pw) || pw.toLowerCase()===a.login || pw===b.old) return json({error:"choose"},400);
      if (!await verifyPassword(string(b.old).slice(0,PW_MAX),a.pw)) return json({error:"password"},403);
      const [r] = await db.batch([
        db.prepare("UPDATE crew_accounts SET pw=?,epoch=epoch+1,fails=0,locked=0 WHERE member=? AND epoch=? AND must=0").bind(await hashPassword(pw),a.member,a.epoch),
        db.prepare("INSERT INTO audit(col,id,op,data,at,who) SELECT 'crew_accounts',?,'password','{}',?,? WHERE changes()>0").bind(a.member,Date.now(),"crew:"+a.member),
        db.prepare("UPDATE crew_sessions SET epoch=? WHERE h=? AND epoch=? AND EXISTS(SELECT 1 FROM crew_accounts WHERE member=? AND epoch=?)").bind(a.epoch+1,h,a.epoch,a.member,a.epoch+1),
        db.prepare("DELETE FROM crew_sessions WHERE member=? AND epoch<=? AND h<>?").bind(a.member,a.epoch,h)
      ]);
      return r.meta.changes ? json({ok:true}) : json({error:"busy"},409);
    }
    if (!isPassword(pw) || pw.toLowerCase()===a.login || await verifyPassword(pw,a.pw)) return json({error:"choose"},400);
    const t = random(32), nh = await digest(t);
    const [,s] = await db.batch([
      db.prepare("UPDATE crew_accounts SET pw=?,must=0,epoch=epoch+1,fails=0,locked=0 WHERE member=? AND epoch=? AND must=1 AND EXISTS(SELECT 1 FROM crew_sessions WHERE h=? AND exp>?)").bind(await hashPassword(pw),a.member,a.epoch,h,Date.now()),
      db.prepare("INSERT INTO crew_sessions(h,member,epoch,exp) SELECT ?,?,?,? WHERE changes()>0").bind(nh,a.member,a.epoch+1,Date.now()+age*1000),
      db.prepare("DELETE FROM crew_sessions WHERE member=? AND epoch<=?").bind(a.member,a.epoch)
    ]);
    return s.meta.changes ? reply({ok:true},t) : invalid();
  }
  if (a.must) return json({error:"password"},403);
  // A tab opened by another account must not change this one's name or ID.
  if (/^(name|rename)$/.test(path) && post && request.headers.get("x-crew-id")!==a.member) return invalid();
  // The contractor changes the name shown beside their work; saved work keeps the name it was signed with.
  if (path==="name" && post) return renameMember(env, a.member, (await bodyOf(request)).name, `${member.n} (เว็บช่าง ${a.login})`, poke);
  // The contractor changes their own ID with their current password.
  if (path==="rename" && post) {
    const b = await bodyOf(request), login = string(b.login).trim().toLowerCase();
    if (!ID_RE.test(login)) return json({error:"input"},400);
    if (!await verifyPassword(string(b.pw).slice(0,PW_MAX), a.pw)) return json({error:"password"},403);
    if (login===a.login) return json({ok:true,login});
    return await renameLogin(db, a.member, login, Date.now(), "crew:"+a.member) ? json({ok:true,login}) : json({error:"duplicate"},409);
  }
  // People management for crew app admins (crew-people.js); web accounts reuse the CS admin code, under the admin's name.
  if (path==="people" || path==="accounts" || /^tgadm(\/|$)/.test(path)) {
    if (!member.adm || request.headers.get("x-crew-id")!==a.member) return json({error:"forbidden"},403);
    const who = `${member.n} (เว็บช่าง ${a.login})`;
    if (path.startsWith("tgadm")) return tgAdm(request,env,"/api/"+path);
    return path==="accounts" ? crewAccounts(request,env,{admin:true,who},poke) : people(request,env,units,a.member,who,poke);
  }
  if (!/^(data|faces|set|fix|photo|avatar|live|tr|blob\/[^/]+|plan\/[^/]+)$/.test(path)) return json({error:"path"},404);
  // A tab opened by a different account must never submit under the new cookie.
  if (path!=="live" && request.headers.get("x-crew-id")!==a.member) return invalid();
  return crew(request,env,"/api/crew/"+path,units,poke,wait,hub,{id:a.member,name:member.n,pic:"",web:true});
}
