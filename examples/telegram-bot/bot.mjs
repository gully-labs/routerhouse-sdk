// Starter trading bot for Telegram on RouterHouse: the logic, with no Telegram and no network in it (index.mjs is the wire).
// It quotes, and it builds an UNSIGNED order for the user's own wallet address. It never holds a key, never signs, never
// sends, never moves funds: the user signs in their own wallet. Change the words, add commands, keep that rule.
//
//   /quote 0.1 ETH USDC base                 the route, venues compared, the least you get, the router fee
//   /order 0.1 ETH USDC base 0xYourAddress   the approval step(s) or the transaction to sign in your own wallet
//   /sellall <mint> <balance> <wallet>       Solana: sell all of a token for SOL and reclaim the token account's deposit
//
// `rh` is a RouterHouse client from @routerhouse/sdk (new RouterHouse({ apiKey })). Tests pass a fake.
export const CHAINS = { base: 8453, bnb: 56, bsc: 56, robinhood: 4663, elysium: 99901, anubis: 6714 };
export const TOKENS = {
  8453: { ETH: ['0x0000000000000000000000000000000000000000', 18], USDC: ['0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6], WETH: ['0x4200000000000000000000000000000000000006', 18] },
  56: { BNB: ['0x0000000000000000000000000000000000000000', 18], USDT: ['0x55d398326f99059fF775485246999027B3197955', 18] },
  4663: { ETH: ['0x0000000000000000000000000000000000000000', 18], USDG: ['0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', 6] },
  99901: { HYPE: ['0x0000000000000000000000000000000000000000', 18], USDC: ['0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65', 6] },
  6714: { GASDAI: ['0x0000000000000000000000000000000000000000', 18] },
};
const HELP = 'Commands:\n/quote 0.1 ETH USDC base\n/order 0.1 ETH USDC base 0xYourAddress\n/sellall <mint> <balance> <wallet> (Solana: sell all and reclaim the deposit)\n\nI never ask for a private key or seed phrase and never sign: you sign in your own wallet.';

export function toUnits(v, dec) {
  const s = String(v).replace(',', '.');
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const [w, f = ''] = s.split('.');
  if (f.length > dec) return null;
  return BigInt(w || '0') * 10n ** BigInt(dec) + BigInt((f + '0'.repeat(dec)).slice(0, dec) || '0');
}
export function fromUnits(raw, dec) {
  const b = BigInt(raw); const d = 10n ** BigInt(dec);
  const frac = (b % d).toString().padStart(dec, '0').slice(0, 6).replace(/0+$/, '');
  return `${b / d}${frac ? '.' + frac : ''}`;
}

/** "/order 0.1 eth usdc base 0x…" -> parsed args or { error } */
export function parse(text) {
  const [cmd, amount, a, b, chainWord = 'base', taker] = String(text).trim().split(/\s+/);
  const chainId = CHAINS[String(chainWord).toLowerCase()];
  if (!chainId) return { error: `Unknown chain. Use: ${Object.keys(CHAINS).join(', ')}` };
  const t = TOKENS[chainId]; const ti = t[String(a).toUpperCase()]; const to = t[String(b).toUpperCase()];
  if (!ti || !to) return { error: `Tokens on this chain: ${Object.keys(t).join(', ')}` };
  const units = toUnits(amount, ti[1]);
  if (!units) return { error: 'That is not an amount.' };
  if (cmd === '/order' && !/^0x[0-9a-fA-F]{40}$/.test(String(taker))) return { error: 'Add your own wallet address at the end: /order 0.1 ETH USDC base 0x…' };
  return { cmd, chainId, input: ti[0], output: to[0], outDec: to[1], units, symbols: [String(a).toUpperCase(), String(b).toUpperCase()], amount, taker };
}

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
/**
 * Solana: sell all and reclaim the deposit. `balance` is the wallet's WHOLE balance of the mint in its smallest unit
 * (read it from the chain). closeInputAccount: 'auto' closes the emptied token account in the same transaction, so its
 * rent deposit returns to the wallet as SOL. RouterHouse takes no fee on the deposit.
 */
export async function sellAll(text, rh) {
  const [, mint, balance, taker] = String(text).trim().split(/\s+/);
  if (!B58.test(String(mint)) || !/^[1-9][0-9]{0,19}$/.test(String(balance)) || !B58.test(String(taker))) return 'Use: /sellall <token mint> <whole balance, smallest unit> <your own wallet>';
  const o = await rh.order({ chainId: 'solana', inputMint: mint, outputMint: SOL_MINT, amount: balance, taker, closeInputAccount: 'auto' }); // sell all and reclaim the deposit
  const c = o.closeAccount;
  const deposit = c?.applied ? `The token account is closed after the swap: ${fromUnits(c.rentReclaimLamports, 9)} SOL deposit comes back to you, no fee on it.` : `The token account stays open (${c?.reason ?? 'not asked'}).`;
  return ['Sign this transaction in your own wallet (base64):', `${String(o.transaction).slice(0, 60)}…`, `You get at least ${fromUnits(o.otherAmountThreshold, 9)} SOL.`, deposit].join('\n');
}

/** text of a message -> reply text (never throws) */
export async function handle(text, rh) {
  const t = String(text ?? '').trim();
  if (/^\/(start|help)\b/.test(t)) return HELP;
  if (/^\/sellall\b/.test(t)) { try { return await sellAll(t, rh); } catch (e) { return `RouterHouse could not do that: ${e?.code ?? ''} ${String(e?.message ?? e).slice(0, 120)}`.trim(); } }
  if (!/^\/(quote|order)\b/.test(t)) return HELP;
  const p = parse(t);
  if (p.error) return p.error;
  try {
    if (p.cmd === '/quote') {
      const q = await rh.quote({ chainId: p.chainId, inputToken: p.input, outputToken: p.output, amount: p.units });
      const chosen = q.venues.find((v) => v.chosen);
      return [`${p.amount} ${p.symbols[0]} → ${fromUnits(q.outAmount, p.outDec)} ${p.symbols[1]}`, `Route: ${chosen?.name ?? q.route.venue}`, `At least ${fromUnits(q.minOutAmount, p.outDec)} ${p.symbols[1]}`, `Router fee ${q.routerFee.bps / 100} %`, `Venues compared: ${q.venues.length} (ranked after network fee)`].join('\n');
    }
    const o = await rh.order({ chainId: p.chainId, inputToken: p.input, outputToken: p.output, amount: p.units, taker: p.taker });
    const steps = o.transaction ? [o.transaction] : o.approvals.map((a) => a.transaction);
    const head = o.transaction ? 'Sign this transaction in your own wallet:' : `First ${steps.length} approval step(s), then send /order again:`;
    return [head, ...steps.map((s, i) => `${i + 1}. to ${s.to}\n   value ${s.value ?? '0'}\n   data ${String(s.data).slice(0, 66)}…`), `You get at least ${fromUnits(o.minOutAmount ?? o.quote?.minOutAmount ?? '0', p.outDec)} ${p.symbols[1]}. Check it in your wallet before you sign.`].join('\n');
  } catch (e) {
    return `RouterHouse could not do that: ${e?.code ?? ''} ${String(e?.message ?? e).slice(0, 120)}`.trim();
  }
}
