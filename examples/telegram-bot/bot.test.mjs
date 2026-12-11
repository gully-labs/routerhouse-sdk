// node --test. The logic with a fake client, then the REAL wire (index.mjs run()) and the REAL client (rh.mjs) against
// a stand-in Telegram Bot API server and a stand-in RouterHouse API on 127.0.0.1. No network, no token.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { handle, handleUpdate, parse, routesAfterFee, links, errorText, CHAINS, PRESETS, TOKENS } from './bot.mjs';
import { run, COMMANDS } from './index.mjs';
import { client } from './rh.mjs';

const QUOTE = { chainId: 8453, outAmount: '143351420', minOutAmount: '142921360', routerFee: { bps: 15 }, route: { venue: 'UNISWAP_V3' }, ranking: { basis: 'netOutAmount', text: 'Ranked on amount out after network fee.' },
  fairPrice: { verdict: 'ok', text: 'within band' }, safety: { summary: 'reference-token', summaryText: 'A well-known token.' }, tradable: true,
  // PancakeSwap lists MORE out but less after its network fee: it must come second
  venues: [{ venue: 'PANCAKESWAP_V3', name: 'PancakeSwap v3', outAmount: '143400000', netOutAmount: '143100000', vsChosenBps: -15 }, { venue: 'UNISWAP_V3', name: 'Uniswap v3', outAmount: '143351420', netOutAmount: '143310000', chosen: true }] };
const fake = () => ({
  calls: [],
  async quote(p) { this.calls.push(['quote', p]); return p.chainId === 'solana' ? { outAmount: '5921870', otherAmountThreshold: '5904100', routePlan: [{ venue: 'Raydium CLMM' }], gullyFee: { feeBps: 15 } } : QUOTE; },
  async order(p) { this.calls.push(['order', p]); return { minOutAmount: '142921360', approvals: [], transaction: { to: '0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6', value: '100000000000000000', data: '0xdeadbeef' } }; },
  async chains() { return [{ name: 'Base', venues: 7, status: 'live' }, { name: 'Solana', venues: 6, status: 'live' }, { name: 'Gone', status: 'unavailable' }]; },
});
const msg = (text, type = 'private') => ({ message: { text, chat: { id: 7, type }, from: { id: 1 } } });
const press = (data) => ({ callback_query: { id: 'cb1', data, message: { message_id: 42, chat: { id: 7 } } } });
const buttons = (call) => (call.params.reply_markup?.inline_keyboard ?? []).flat();

test('/start: a menu with Quote, Chains, Open the app and Help; it says it never signs', async () => {
  const [c] = await handleUpdate(msg('/start'), fake());
  assert.equal(c.method, 'sendMessage');
  assert.match(c.params.text, /never ask for a private key or seed phrase and never sign/);
  assert.deepEqual(buttons(c).map((b) => b.callback_data ?? b.url), ['q', 'chains', 'https://app.routerhouse.xyz/', 'help']);
});

test('/quote with no words: the chain picker, then the pairs, then the quote in the same message', async () => {
  const rh = fake();
  const [pick] = await handleUpdate(msg('/quote'), rh);
  assert.deepEqual(buttons(pick).map((b) => b.callback_data), [...Object.keys(CHAINS).map((k) => `c:${k}`), 'menu']);
  const [ack, pairs] = await handleUpdate(press('c:base'), rh);
  assert.deepEqual([ack.method, ack.params.callback_query_id], ['answerCallbackQuery', 'cb1']);
  assert.equal(pairs.method, 'editMessageText'); assert.equal(pairs.params.message_id, 42);
  assert.deepEqual(buttons(pairs).map((b) => b.callback_data), ['p:base:0', 'p:base:1', 'q']);
  const [, q] = await handleUpdate(press('p:base:0'), rh);
  assert.deepEqual(rh.calls.at(-1), ['quote', { chainId: 8453, inputToken: TOKENS.base.ETH[0], outputToken: TOKENS.base.USDC[0], amount: 10n ** 16n }]);
  assert.match(q.params.text, /^0\.01 ETH → 143\.35142 USDC on Base\nRoute: Uniswap v3\nAfter network fee \(2 routes compared\):\n✓ Uniswap v3: 143\.31 USDC\n• PancakeSwap v3: 143\.1 USDC \(-15 bps\)\nAt least 142\.92136 USDC · router fee 0\.15 %\nFair price: ok · Checks: reference-token$/);
  const b = buttons(q);
  assert.equal(b[0].url, `https://app.routerhouse.xyz/embed/swap/?chain=8453&buy=${TOKENS.base.USDC[0]}&lock=buy`, 'Swap in app deep link');
  assert.equal(b[1].url, `https://api.routerhouse.xyz/s/swap?chain=8453&buy=${TOKENS.base.USDC[0]}`, 'share card link');
  assert.deepEqual(b.slice(2).map((x) => x.callback_data), ['p:base:0', 'q'], 'Refresh asks the same pair again');
});

test('every preset parses, every chain has presets, callback data stays under Telegram\'s 64 bytes', () => {
  for (const [chain, list] of Object.entries(PRESETS)) for (const [i, [amt, a, b]] of list.entries()) {
    assert.equal(parse(`/quote ${amt} ${a} ${b} ${chain}`).error, undefined, `${chain} ${a}/${b}`);
    assert.ok(Buffer.byteLength(`p:${chain}:${i}`) <= 64);
  }
  assert.deepEqual(Object.keys(PRESETS), Object.keys(CHAINS));
});

test('the comparison is sorted on netOutAmount, not on outAmount', () => {
  assert.deepEqual(routesAfterFee(QUOTE).map((v) => v.name), ['Uniswap v3', 'PancakeSwap v3']);
});

test('Solana: mints, the route legs, no share card (the card link is for EVM token addresses)', async () => {
  const rh = fake();
  const [c] = await handleUpdate(msg('/quote 0.1 SOL USDC solana'), rh);
  assert.deepEqual(rh.calls.at(-1)[1], { chainId: 'solana', inputMint: TOKENS.solana.SOL[0], outputMint: TOKENS.solana.USDC[0], amount: 10n ** 8n });
  assert.match(c.params.text, /^0\.1 SOL → 5\.92187 USDC on Solana\nRoute: Raydium CLMM\nAt least 5\.9041 USDC · router fee 0\.15 %$/);
  assert.deepEqual(buttons(c).map((b) => b.url ?? b.callback_data), ['https://app.routerhouse.xyz/', 'q']);
  assert.equal(links(parse('/quote 25 USDC ETH base')).share, null, 'no card for a native-coin buy');
});

test('/order: needs the user\'s own address, returns the UNSIGNED transaction, and stays out of groups', async () => {
  const rh = fake();
  assert.match(await handle('/order 0.1 ETH USDC base', rh), /your own wallet address/);
  const r = await handle(`/order 0.1 ETH USDC base 0x${'a'.repeat(40)}`, rh);
  assert.equal(rh.calls.at(-1)[1].taker, `0x${'a'.repeat(40)}`);
  assert.match(r, /Sign this transaction in your own wallet[\s\S]*to 0x7577[\s\S]*Check it in your wallet before you sign/);
  const n = rh.calls.length;
  const [g] = await handleUpdate(msg(`/order 0.1 ETH USDC base 0x${'a'.repeat(40)}`, 'supergroup'), rh);
  assert.match(g.params.text, /only in a private chat/); assert.equal(rh.calls.length, n, 'no order is built in a group');
  assert.deepEqual(await handleUpdate(msg('gm', 'supergroup'), rh), [], 'quiet in groups unless asked');
});

test('refusals in plain words: busy with the wait, no route, and a Try again button', async () => {
  const busy = { quote: async () => { throw Object.assign(new Error('busy'), { code: 'BUSY', status: 503, retryAfter: 3 }); } };
  const [, c] = await handleUpdate(press('p:bnb:0'), busy);
  assert.equal(c.params.text, 'RouterHouse is busy right now. Try again in 3 s.');
  assert.deepEqual(buttons(c).map((b) => b.callback_data), ['p:bnb:0', 'q']);
  assert.equal(errorText({ code: 'NO_ROUTE' }), 'No route for this pair right now.');
  assert.match(errorText({ code: 'RATE_LIMITED', status: 429 }), /busy right now\. Try again in a moment\./);
  assert.match(errorText({ code: 'FAIR_PRICE_REFUSED' }), /no order/);
});

test('/chains reads the live list; unknown input gets help; parse names the problem', async () => {
  assert.equal(await handle('/chains', fake()), 'Chains RouterHouse serves now:\n• Base: 7 venues\n• Solana: 6 venues');
  assert.match(await handle('/chains', { chains: async () => { throw new Error('down'); } }), /Chains this bot knows:\n• Base/);
  assert.match(await handle('hello', fake()), /never ask for a private key/);
  assert.match(parse('/quote 1 ETH USDC mars').error, /Unknown chain/);
  assert.match(parse('/quote 1 ETH DOGE base').error, /Tokens on Base: ETH, USDC, WETH/);
  assert.equal(parse('/quote@my_bot 1 ETH USDC bsc').error, 'Tokens on BNB Chain: BNB, USDT');
});

test('a stale or unknown button is still answered and lands on the menu', async () => {
  const out = await handleUpdate(press('p:mars:9'), fake());
  assert.equal(out[0].method, 'answerCallbackQuery'); assert.match(out[1].params.text, /RouterHouse swap quotes/);
  assert.deepEqual(await handleUpdate({ callback_query: { id: 'x', data: 'q' } }, fake()), [{ method: 'answerCallbackQuery', params: { callback_query_id: 'x' } }]);
});

test('the bot holds no key and signs nothing: no signing code, no key material in the source', () => {
  for (const f of ['bot.mjs', 'index.mjs', 'rh.mjs']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /privateKey|PRIVATE_KEY|mnemonic|signTransaction|sendTransaction|eth_sendRawTransaction|sendRawTransaction|secretKey/i, f);
  }
});

// ---- the real wire and the real client against stand-in servers ------------------------------------------------------
const listen = (handler) => new Promise((ok) => { const s = http.createServer(handler); s.listen(0, '127.0.0.1', () => ok(s)); });
const body = async (req) => { let raw = ''; for await (const c of req) raw += c; return raw ? JSON.parse(raw) : {}; };

test('end to end: /start, the buttons and a quote through a stand-in Bot API and a stand-in RouterHouse API', async () => {
  const TOKEN = '123456:TEST-not-a-real-token';
  const rhSeen = [];
  let busyOnce = true;
  const rhApi = await listen((req, res) => {
    const u = new URL(req.url, 'http://x'); rhSeen.push(u.pathname + u.search);
    res.setHeader('content-type', 'application/json');
    if (u.pathname === '/v1/chains') return res.end(JSON.stringify({ chains: [{ name: 'Base', venues: 7, status: 'live' }] }));
    if (u.pathname === '/v1/quote' && u.searchParams.get('chainId') === '56' && busyOnce) { busyOnce = false; res.writeHead(503, { 'retry-after': '2' }); return res.end(JSON.stringify({ error: { code: 'BUSY', message: 'The router is busy' } })); }
    if (u.pathname === '/v1/quote') return res.end(JSON.stringify(QUOTE));
    res.writeHead(404); res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'x' } }));
  });
  const queue = [msg('/start'), press('q'), press('c:base'), press('p:base:0'), press('p:bnb:0'), msg('/chains')].map((u, i) => ({ update_id: 100 + i, ...u }));
  const sent = []; const offsets = [];
  const ac = new AbortController();
  const tg = await listen(async (req, res) => {
    const [, tok, method] = req.url.match(/^\/bot([^/]+)\/(\w+)$/) ?? [];
    const p = await body(req);
    res.setHeader('content-type', 'application/json');
    if (tok !== TOKEN) { res.writeHead(401); return res.end(JSON.stringify({ ok: false, description: 'Unauthorized' })); }
    if (method === 'getUpdates') {
      offsets.push(p.offset);
      const ups = queue.filter((u) => u.update_id >= p.offset).slice(0, 2); // two at a time, as Telegram may batch
      if (!ups.length) { setTimeout(() => ac.abort(), 20); return res.end(JSON.stringify({ ok: true, result: [] })); }
      return res.end(JSON.stringify({ ok: true, result: ups }));
    }
    sent.push([method, p]);
    res.end(JSON.stringify({ ok: true, result: method === 'sendMessage' ? { message_id: 42 } : true }));
  });
  const logs = [];
  try {
    await run({ token: TOKEN, rh: client({ baseUrl: `http://127.0.0.1:${rhApi.address().port}`, apiKey: '' }), apiBase: `http://127.0.0.1:${tg.address().port}`, signal: ac.signal, pollSeconds: 1, log: (m) => logs.push(m) });
  } finally { tg.close(); rhApi.close(); tg.closeAllConnections?.(); rhApi.closeAllConnections?.(); }
  assert.deepEqual(logs, [], 'no failed Bot API call');
  assert.deepEqual(sent[0], ['setMyCommands', { commands: COMMANDS }]);
  assert.deepEqual(sent.slice(1).map(([m]) => m), ['sendMessage', 'answerCallbackQuery', 'editMessageText', 'answerCallbackQuery', 'editMessageText', 'answerCallbackQuery', 'editMessageText', 'answerCallbackQuery', 'editMessageText', 'sendMessage']);
  assert.match(sent[1][1].text, /RouterHouse swap quotes/);
  assert.equal(sent[3][1].text, 'Pick a chain:');
  assert.equal(sent[5][1].text, 'Pick a pair on Base:');
  assert.match(sent[7][1].text, /0\.01 ETH → 143\.35142 USDC on Base[\s\S]*After network fee \(2 routes compared\)/);
  assert.equal(sent[7][1].reply_markup.inline_keyboard[0][0].text, '🔁 Swap in app');
  assert.equal(sent[9][1].text, 'RouterHouse is busy right now. Try again in 2 s.', 'the API\'s 503 BUSY + Retry-After reaches the chat in plain words');
  assert.equal(sent[10][1].text, 'Chains RouterHouse serves now:\n• Base: 7 venues');
  assert.ok(rhSeen.includes(`/v1/quote?chainId=8453&inputToken=${TOKENS.base.ETH[0]}&outputToken=${TOKENS.base.USDC[0]}&amount=10000000000000000`), rhSeen.join(' '));
  assert.equal(offsets.at(-1), 106, 'every update is acknowledged by the next offset');
  assert.ok(!rhSeen.some((p) => p.startsWith('/v1/order')), 'no order is built unless the user asks with their own address');
});
