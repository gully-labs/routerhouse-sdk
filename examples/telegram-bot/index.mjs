// The Telegram wire for bot.mjs: long polling (no server, no webhook), plain fetch, no dependency.
//   node index.mjs                                                   dry run: type commands, see the replies and buttons
//   TELEGRAM_BOT_TOKEN=123:abc ROUTERHOUSE_API_KEY=... node index.mjs
// Your bot token stays in your environment; never commit it, never paste it in a chat. The bot holds no wallet key.
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { handleUpdate } from './bot.mjs';
import { client } from './rh.mjs';

export const COMMANDS = [
  { command: 'quote', description: 'A quote: pick with buttons, or /quote 0.1 ETH USDC base' },
  { command: 'order', description: 'An unsigned order for your own wallet (private chat)' },
  { command: 'chains', description: 'Chains RouterHouse serves' },
  { command: 'help', description: 'Help' },
];

/**
 * Runs the bot until `signal` aborts. `apiBase` is the Bot API host (tests point it at a stand-in server).
 * Every update becomes the calls handleUpdate() returns; a failed call is logged and the loop goes on.
 */
export async function run({ token, rh = client(), apiBase = process.env.TELEGRAM_API_BASE ?? 'https://api.telegram.org', signal, pollSeconds = 25, log = console.error } = {}) {
  const api = async (method, body) => {
    // one controller per call: aborted by the caller's signal or after the long poll plus 15 s (works on Node 18)
    const ac = new AbortController(); const stop = () => ac.abort();
    const timer = setTimeout(stop, (pollSeconds + 15) * 1000); signal?.addEventListener('abort', stop, { once: true });
    let r;
    try { r = await fetch(`${apiBase}/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal }); }
    finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw Object.assign(new Error(`${method}: ${j.description ?? r.status}`), { retryAfter: j.parameters?.retry_after });
    return j.result;
  };
  await api('setMyCommands', { commands: COMMANDS });
  let offset = 0;
  while (!signal?.aborted) {
    try {
      const ups = await api('getUpdates', { offset, timeout: pollSeconds, allowed_updates: ['message', 'callback_query'] });
      for (const u of ups) {
        offset = u.update_id + 1;
        for (const call of await handleUpdate(u, rh)) {
          // "message is not modified" (a Refresh with the same quote) is fine; anything else is logged
          await api(call.method, call.params).catch((e) => { if (!/not modified/.test(e.message)) log(e.message); });
        }
      }
    } catch (e) {
      if (signal?.aborted) break;
      log(e.message);
      await new Promise((ok) => setTimeout(ok, (e.retryAfter ?? 5) * 1000));
    }
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (token) await run({ token });
  else {
    console.log('dry run (no TELEGRAM_BOT_TOKEN): type a command, e.g. /start, /quote, /quote 0.1 ETH USDC base. A button is pressed by typing its data, e.g. c:base');
    const rh = client();
    for await (const line of readline.createInterface({ input: process.stdin })) {
      const t = line.trim(); if (!t) continue;
      const update = t.startsWith('/') ? { message: { text: t, chat: { id: 0, type: 'private' } } } : { callback_query: { id: 'dry', data: t, message: { message_id: 1, chat: { id: 0 } } } };
      for (const c of await handleUpdate(update, rh)) {
        if (!c.params.text) continue;
        console.log(c.params.text);
        for (const row of c.params.reply_markup?.inline_keyboard ?? []) console.log('  ' + row.map((b) => `[${b.text}${b.url ? ' -> ' + b.url : ' = ' + b.callback_data}]`).join(' '));
        console.log('');
      }
    }
  }
}
