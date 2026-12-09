// Finds the Telegram chat that stores photos: TG_CHAT_ID if set; else a group/channel the bot is in
// (saved in D1 once found); until a group exists, the private chat of whoever messaged the bot.
async function discover(env) {
  const r = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getUpdates?allowed_updates=${encodeURIComponent('["message","channel_post","my_chat_member"]')}`);
  const d = await r.json().catch(() => ({}));
  let group = null, priv = null;
  for (const u of d.result || []) {
    const c = (u.message || u.channel_post || u.my_chat_member || {}).chat;
    if (!c) continue;
    if (c.type === "private") priv = String(c.id); else group = String(c.id);
  }
  return group ? { chat: group, type: "group" } : priv ? { chat: priv, type: "private" } : null;
}
export async function tgChat(env) {
  if (env.TG_CHAT_ID) return env.TG_CHAT_ID;
  let saved = null;
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col='_config' AND id='tg'").first();
  if (row) { try { saved = JSON.parse(row.data); } catch {} }
  if (saved?.chat && saved.type !== "private") return saved.chat;
  const found = await discover(env).catch(() => null);
  if (found && (!saved || found.type === "group" || found.chat !== saved.chat)) {
    await env.DB.prepare("INSERT OR REPLACE INTO docs (col,id,data,at,del) VALUES ('_config','tg',?,?,1)").bind(JSON.stringify(found), Date.now()).run();
    return found.chat;
  }
  return saved?.chat || found?.chat || null;
}
