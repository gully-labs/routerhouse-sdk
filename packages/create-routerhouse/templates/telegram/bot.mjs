// A Telegram bot that quotes swaps on RouterHouse by Gully Core. Quotes only: it never signs or sends a transaction
// and never asks anyone for a key. Node 18+, no dependencies; long polling (no public server needed).
//   TELEGRAM_BOT_TOKEN=<from @BotFather> [ROUTERHOUSE_API_KEY=<optional>] node bot.mjs
//   In Telegram: /quote base ETH USDC 0.01      /chains
export const TOKENS = {
  base: { chainId: 8453, ETH: ['0x0000000000000000000000000000000000000000', 18], USDC: ['0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6] },
  bnb: { chainId: 56, BNB: ['0x0000000000000000000000000000000000000000', 18], USDT: ['0x55d398326f99059fF775485246999027B3197955', 18] },
  robinhood: { chainId: 4663, ETH: ['0x0000000000000000000000000000000000000000', 18], USDG: ['0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', 6] },
};
const API = process.env.ROUTERHOUSE_API ?? 'https://api.routerhouse.xyz';

/** "/quote base ETH USDC 0.01" -> quote params, or an error text for the chat. */
export function parseQuote(text) {
  const [, chain, sell, buy, amt] = String(text).trim().split(/\s+/);
  const c = TOKENS[String(chain ?? '').toLowerCase()];
  if (!c) return { error: `Usage: /quote <chain> <sell> <buy> <amount>. Chains: ${Object.keys(TOKENS).join(', ')}` };
  const s = c[String(sell ?? '').toUpperCase()]; const b = c[String(buy ?? '').toUpperCase()];
  if (!s || !b) return { error: `Tokens on ${chain}: ${Object.keys(c).filter((k) => k !== 'chainId').join(', ')}` };
  if (!/^\d+(\.\d+)?$/.test(String(amt ?? ''))) return { error: 'The amount is a number, like 0.01' };
  const [whole, frac = ''] = String(amt).split('.');
  const amount = BigInt(whole + frac.padEnd(s[1], '0').slice(0, s[1])).toString();
  if (amount === '0') return { error: 'The amount is too small' };
  return { chainId: c.chainId, inputToken: s[0], outputToken: b[0], amount, outDecimals: b[1], label: `${amt} ${sell.toUpperCase()} → ${buy.toUpperCase()}` };
}
export const fmt = (v, d) => { const s = BigInt(v).toString().padStart(d + 1, '0'); const w = s.slice(0, -d) || '0'; const f = s.slice(-d).replace(/0+$/, '').slice(0, 6); return f ? `${w}.${f}` : w; };

export async function answer(text) {
  if (/^\/chains/.test(text)) {
    const r = await (await fetch(`${API}/v1/chains`)).json();
    return 'RouterHouse chains:\n' + r.chains.map((c) => `• ${c.name} (${c.chainId}): ${c.status}, ${c.venues ?? '?'} venues`).join('\n');
  }
  if (!/^\/quote/.test(text)) return 'Try /quote base ETH USDC 0.01 or /chains. Quotes only: nothing is signed here.';
  const p = parseQuote(text);
  if (p.error) return p.error;
  const key = process.env.ROUTERHOUSE_API_KEY;
  const r = await fetch(`${API}/v1/quote?` + new URLSearchParams({ chainId: p.chainId, inputToken: p.inputToken, outputToken: p.outputToken, amount: p.amount }), { headers: key ? { 'x-api-key': key } : {} });
  const q = await r.json();
  if (!r.ok) return `No quote: ${q.error?.message ?? r.status}`;
  const lines = q.venues.slice(0, 5).map((v) => `${v.chosen ? '✅' : '•'} ${v.name}: ${fmt(v.outAmount, p.outDecimals)}`);
  return `${p.label}\nBest: ${fmt(q.outAmount, p.outDecimals)} via ${q.route.venue}\nVenues compared:\n${lines.join('\n')}\nRouter fee: ${q.routerFee.bps ?? 0} bps. Quote only, not a trade.`;
}

async function main() {
  const T = process.env.TELEGRAM_BOT_TOKEN;
  if (!T) { console.error('set TELEGRAM_BOT_TOKEN (from @BotFather)'); process.exit(2); }
  const tg = (m, b) => fetch(`https://api.telegram.org/bot${T}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json());
  let offset = 0;
  console.log('RouterHouse quote bot running (Ctrl-C to stop)');
  for (;;) {
    const u = await tg('getUpdates', { offset, timeout: 30, allowed_updates: ['message'] }).catch(() => ({ result: [] }));
    for (const x of u.result ?? []) {
      offset = x.update_id + 1;
      const text = x.message?.text; if (!text) continue;
      const reply = await answer(text).catch((e) => `Something went wrong: ${e.message}`);
      await tg('sendMessage', { chat_id: x.message.chat.id, text: reply, reply_to_message_id: x.message.message_id }).catch(() => {});
    }
  }
}
if (process.argv[1]?.endsWith('bot.mjs')) main();
