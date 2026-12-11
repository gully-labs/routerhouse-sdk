// Registers the slash commands of bot.mjs for your Discord app (run once, and again when COMMANDS changes).
//   DISCORD_APP_ID=<id> DISCORD_BOT_TOKEN=<token> node register.mjs             # everywhere (can take up to an hour)
//   DISCORD_APP_ID=<id> DISCORD_BOT_TOKEN=<token> node register.mjs <guild id>   # one server, at once
// The bot token stays in your environment: never commit it, never paste it in a chat. It is used here only.
import { COMMANDS } from './bot.mjs';

const { DISCORD_APP_ID: app, DISCORD_BOT_TOKEN: token } = process.env;
const guild = process.argv[2];
if (!app || !token) { console.error('usage: DISCORD_APP_ID=... DISCORD_BOT_TOKEN=... node register.mjs [guild id]'); process.exit(2); }
const base = process.env.DISCORD_API_BASE ?? 'https://discord.com/api/v10';
const r = await fetch(`${base}/applications/${app}/${guild ? `guilds/${guild}/` : ''}commands`, { method: 'PUT', headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(COMMANDS) });
const j = await r.json().catch(() => null);
if (!r.ok) { console.error(`Discord answered ${r.status}: ${j?.message ?? ''}`); process.exit(1); }
console.log(`registered ${j.length} command(s): ${j.map((c) => '/' + c.name).join(', ')}${guild ? ` in server ${guild}` : ''}`);
