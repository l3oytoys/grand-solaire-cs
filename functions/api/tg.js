// Finds the Telegram chat that stores photos: TG_CHAT_ID if set; else a group/channel the bot is in (saved in D1 once found).
// Private chats are never used: anyone can message the bot, so a private chat could belong to a stranger.
// With no group, tgChat returns null and uploads go to R2 instead.
async function discover(env) {
  const r = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getUpdates?allowed_updates=${encodeURIComponent('["message","channel_post","my_chat_member"]')}`);
  const d = await r.json().catch(() => ({}));
  let group = null;
  for (const u of d.result || []) {
    const c = (u.message || u.channel_post || u.my_chat_member || {}).chat;
    if (c && c.type !== "private") group = String(c.id);
  }
  return group;
}
export const saveTgChat = (env, chat) => env.DB.prepare("INSERT OR REPLACE INTO docs (col,id,data,at,del) VALUES ('_config','tg',?,?,1)").bind(JSON.stringify({ chat, type: "group" }), Date.now()).run();
export async function tgChat(env) {
  if (env.TG_CHAT_ID) return env.TG_CHAT_ID;
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col='_config' AND id='tg'").first();
  let saved = null;
  if (row) { try { saved = JSON.parse(row.data); } catch {} }
  if (saved?.chat && saved.type !== "private") return saved.chat;
  // Asking Telegram costs a round trip, so with no group yet ask at most once a minute (the time of the last miss is kept in the same row).
  if (Date.now() - (saved?.miss || 0) < 60000) return null;
  const found = await discover(env).catch(() => null);
  if (found) await saveTgChat(env, found);
  else await env.DB.prepare("INSERT OR REPLACE INTO docs (col,id,data,at,del) VALUES ('_config','tg',?,?,1)").bind(JSON.stringify({ miss: Date.now() }), Date.now()).run();
  return found;
}
