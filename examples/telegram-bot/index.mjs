// The Telegram wire for bot.mjs: long polling (no server, no webhook), plain fetch, no other dependency.
//   npm run build -w @routerhouse/sdk        (once; or npm i @routerhouse/sdk when it is published and change the import)
//   TELEGRAM_BOT_TOKEN=123:abc ROUTERHOUSE_API_KEY=... node examples/telegram-bot/index.mjs
// Without TELEGRAM_BOT_TOKEN it runs in DRY RUN: it reads lines from stdin and prints the replies (try "/quote 0.1 ETH USDC base").
// Your bot token stays in your environment; never commit it, never paste it in a chat.
import readline from 'node:readline';
import { RouterHouse } from '../../packages/sdk/dist/index.js';
import { handle } from './bot.mjs';

const rh = new RouterHouse({ apiKey: process.env.ROUTERHOUSE_API_KEY, baseUrl: process.env.ROUTERHOUSE_BASE_URL });
const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.log('dry run: type a command, e.g. /quote 0.1 ETH USDC base');
  const rl = readline.createInterface({ input: process.stdin });
  for await (const line of rl) console.log(await handle(line, rh), '\n');
} else {
  const api = async (method, body) => {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(40_000) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw Object.assign(new Error(`${method}: ${j.description ?? r.status}`), { retryAfter: j.parameters?.retry_after });
    return j.result;
  };
  await api('setMyCommands', { commands: [{ command: 'quote', description: 'A quote: /quote 0.1 ETH USDC base' }, { command: 'order', description: 'An unsigned order for your wallet' }, { command: 'sellall', description: 'Solana: sell all and reclaim the deposit' }, { command: 'help', description: 'Help' }] });
  let offset = 0;
  for (;;) {
    try {
      const ups = await api('getUpdates', { offset, timeout: 25, allowed_updates: ['message'] });
      for (const u of ups) {
        offset = u.update_id + 1;
        const m = u.message; if (!m?.text || m.from?.is_bot) continue;
        await api('sendMessage', { chat_id: m.chat.id, text: await handle(m.text, rh), disable_web_page_preview: true });
      }
    } catch (e) { console.error(e.message); await new Promise((ok) => setTimeout(ok, (e.retryAfter ?? 5) * 1000)); }
  }
}
