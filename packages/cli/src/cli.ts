#!/usr/bin/env node
// rh: the RouterHouse command line. Reads only: it never signs or sends. `rh order --dry-run` prints the transaction for
// you to sign elsewhere (to sign from a terminal, use `gullycore router swap` from @gullylabs/core-cli).
import { RouterHouse, RouterHouseError, resolveToken, parseUnits, formatUnits, bps, CHAIN_NAMES, DEFAULT_TOKENS, type Address, type Hex } from '@routerhouse/sdk';

/** The venue-kind words, as `gullycore router venues` writes them (@gullylabs/core-cli, commands/router.ts). */
export const KIND_WORDS: Readonly<Record<string, string>> = {
  'gullycore-cl': 'Gully Core pools (price range)',
  'gullycore-bin': 'Gully Core pools (bins)',
  v2: 'constant-product pools',
  v3: 'price-range pools',
  slipstream: 'price-range pools',
  algebra: 'price-range pools',
};

const CHAIN_ALIASES: Record<string, number> = { base: 8453, bnb: 56, bsc: 56, robinhood: 4663, elysium: 99901, anubis: 6714 };
const HELP = `rh: RouterHouse by Gully Core (https://docs.routerhouse.xyz)

  rh chains                                   chains served, venues, router fee
  rh venues  --chain base                     venues on a chain and how each is reached
  rh quote   --chain base --in ETH --out USDC --amount 0.01 [--slippage auto|<bps>] [--venues A,B] [--exclude A,B]
  rh order   --chain base --in ETH --out USDC --amount 0.01 --taker 0x... --dry-run [--recipient 0x...]
  rh status  --chain base --tx 0x...

  Tokens: a symbol (${Object.entries(DEFAULT_TOKENS).map(([c, l]) => `${CHAIN_NAMES[Number(c)]}: ${l.map((t) => t.symbol).join('/')}`).join('; ')})
          or an address with --in-decimals / --out-decimals. --raw takes --amount in the smallest unit.
  Options: --json, --api-key <key> (or ROUTERHOUSE_API_KEY), --base-url <url>
  rh never signs or sends. Outside venues pass through a fill router that is not audited.`;

export function parseArgs(argv: string[]): { cmd: string; f: Record<string, string | true> } {
  const [cmd = 'help', ...rest] = argv;
  const f: Record<string, string | true> = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (!a.startsWith('--')) throw new Usage(`unexpected argument "${a}"`);
    const k = a.slice(2);
    const n = rest[i + 1];
    if (n === undefined || n.startsWith('--')) f[k] = true; else { f[k] = n; i++; }
  }
  return { cmd, f };
}

class Usage extends Error {}
const s = (v: string | true | undefined, name: string): string => { if (typeof v !== 'string' || !v) throw new Usage(`--${name} is required`); return v; };

export function chainOf(v: string | true | undefined): number {
  const x = s(v, 'chain').toLowerCase();
  const id = CHAIN_ALIASES[x] ?? Number(x);
  if (!CHAIN_NAMES[id]) throw new Usage(`unknown chain "${x}" (served: ${Object.entries(CHAIN_NAMES).map(([i, n]) => `${n} ${i}`).join(', ')})`);
  return id;
}

function token(chainId: number, v: string | true | undefined, dec: string | true | undefined, name: string): { address: Address; symbol: string; decimals: number } {
  const x = s(v, name);
  const t = resolveToken(chainId, x);
  if (t) return t;
  if (/^0x[0-9a-fA-F]{40}$/.test(x)) {
    if (typeof dec !== 'string') throw new Usage(`unknown token ${x}: add --${name}-decimals <n> (or use --raw)`);
    return { address: x as Address, symbol: x.slice(0, 8) + '…', decimals: Number(dec) };
  }
  throw new Usage(`unknown token "${x}" on ${CHAIN_NAMES[chainId]}`);
}

export async function run(argv: string[], out: (s: string) => void = (x) => process.stdout.write(x + '\n'), client?: RouterHouse): Promise<number> {
  let a: ReturnType<typeof parseArgs>;
  try { a = parseArgs(argv); } catch (e) { out(`error: ${(e as Error).message}\n\n${HELP}`); return 2; }
  const { cmd, f } = a;
  if (cmd === 'help' || f.help) { out(HELP); return 0; }
  const json = f.json === true;
  const rh = client ?? new RouterHouse({ apiKey: typeof f['api-key'] === 'string' ? f['api-key'] : process.env.ROUTERHOUSE_API_KEY, baseUrl: typeof f['base-url'] === 'string' ? f['base-url'] : process.env.ROUTERHOUSE_BASE_URL });
  try {
    if (cmd === 'chains') {
      const c = await rh.chains();
      if (json) return out(JSON.stringify(c, null, 2)), 0;
      for (const x of c) out(`${x.name.padEnd(16)} ${String(x.chainId).padEnd(6)} ${x.status.padEnd(11)} venues ${String(x.venues ?? '-').padEnd(3)} router fee ${bps(x.routerFeeBps)} (0 on Gully Core pools)`);
      out('The fill router is not audited.');
      return 0;
    }
    if (cmd === 'venues') {
      const v = await rh.venues(chainOf(f.chain));
      if (json) return out(JSON.stringify(v, null, 2)), 0;
      for (const x of v.venues) out(`${x.name.padEnd(24)} ${(KIND_WORDS[x.kind] ?? x.kind).padEnd(32)} ${x.via === 'gully-core-pools' ? 'no router fee' : 'router fee ' + bps(x.routerFeeBps)}${x.enabled ? '' : '  (off)'}`);
      return 0;
    }
    if (cmd === 'quote' || cmd === 'order') {
      const chainId = chainOf(f.chain);
      const tin = token(chainId, f.in, f['in-decimals'], 'in');
      const tout = token(chainId, f.out, f['out-decimals'], 'out');
      const amount = f.raw ? s(f.amount, 'amount') : parseUnits(s(f.amount, 'amount'), tin.decimals).toString();
      const slip = typeof f.slippage === 'string' ? (f.slippage === 'auto' ? 'auto' : Number(f.slippage)) : undefined;
      const base = { chainId, inputToken: tin.address, outputToken: tout.address, amount, slippageBps: slip as number | 'auto' | undefined,
        venues: typeof f.venues === 'string' ? f.venues.split(',') : undefined, excludeVenues: typeof f.exclude === 'string' ? f.exclude.split(',') : undefined };
      if (cmd === 'order' && f['dry-run'] !== true) { out('error: rh never signs. Use --dry-run to print the transaction, then sign it in your wallet (or use `gullycore router swap`).'); return 2; }
      const q = cmd === 'quote' ? await rh.quote(base) : await rh.order({ ...base, taker: s(f.taker, 'taker') as Address, recipient: typeof f.recipient === 'string' ? (f.recipient as Address) : undefined });
      if (json) return out(JSON.stringify(q, null, 2)), 0;
      out(`${formatUnits(q.inAmount, tin.decimals)} ${tin.symbol} -> about ${formatUnits(q.outAmount, tout.decimals)} ${tout.symbol} on ${CHAIN_NAMES[chainId]}`);
      out(`at least ${formatUnits(q.minOutAmount, tout.decimals)} ${tout.symbol} (price protection ${bps(q.slippageBps)}${q.slippageMode === 'auto' ? ', auto' : ''})`);
      out(`router fee ${q.routerFee.bps === 0 ? 'none (Gully Core pools)' : bps(q.routerFee.bps)}; price impact ${bps(q.priceImpactBps)}`);
      out('venues compared:');
      for (const v of q.venues) out(`  ${v.chosen ? '>' : ' '} ${v.name.padEnd(28)} ${formatUnits(v.outAmount, tout.decimals).padStart(18)}  ${v.chosen ? 'route' : v.vsChosenBps === null ? '' : (v.vsChosenBps / 100).toFixed(2) + '%'}`);
      if ('transaction' in q) {
        const o = q as import('@routerhouse/sdk').Order;
        if (o.approvals.length) { out('approve first (send from the taker, then run rh order again):'); for (const x of o.approvals) out(`  to ${x.transaction.to} data ${x.transaction.data}`); }
        if (o.transaction) out(`transaction (unsigned, sign in your wallet):\n  chain ${o.transaction.chainId}\n  to    ${o.transaction.to}\n  value ${o.transaction.value}\n  data  ${o.transaction.data}`);
      }
      for (const n of q.notes) out(n);
      return 0;
    }
    if (cmd === 'status') {
      const st = await rh.status(s(f.tx, 'tx') as Hex, chainOf(f.chain));
      if (json) return out(JSON.stringify(st, null, 2)), 0;
      out(`${st.status}${st.blockNumber ? ` in block ${st.blockNumber} (${st.confirmations} confirmations)` : ''}${st.via ? `, via ${st.via}` : ''}${st.explorerUrl ? `\n${st.explorerUrl}` : ''}`);
      return 0;
    }
    out(`error: unknown command "${cmd}"\n\n${HELP}`);
    return 2;
  } catch (e) {
    if (e instanceof Usage) { out(`error: ${e.message}`); return 2; }
    if (e instanceof RouterHouseError) { out(json ? JSON.stringify({ error: { code: e.code, message: e.message, details: e.details } }) : `error ${e.code}: ${e.message}`); return e.retryable ? 75 : 1; }
    out(`error: ${(e as Error).message}`);
    return 1;
  }
}

const isMain = typeof process !== 'undefined' && process.argv[1] && /(?:^|[\\/])(rh|routerhouse|cli\.js)$/.test(process.argv[1]);
if (isMain) run(process.argv.slice(2)).then((c) => process.exit(c));
