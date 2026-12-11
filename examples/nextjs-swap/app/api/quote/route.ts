import { NextResponse } from 'next/server';
import { rh } from '../../../lib/routerhouse';

const NATIVE = '0x0000000000000000000000000000000000000000';
/** A small native-coin sale per chain: what the page's chain picker offers. */
const PAIRS: Record<string, { buy: string; amount: string }> = {
  '8453': { buy: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', amount: '1000000000000000' },
  '56': { buy: '0x55d398326f99059fF775485246999027B3197955', amount: '10000000000000000' },
  '4663': { buy: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', amount: '1000000000000000' },
  '99901': { buy: '0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65', amount: '10000000000000000' },
};

/** GET /api/quote?chainId=8453[&amount=<smallest unit>]: a native coin -> stablecoin quote, called from your server with your key. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const chainId = sp.get('chainId') ?? '8453';
  const pair = PAIRS[chainId];
  if (!pair) return NextResponse.json({ error: `chainId is one of ${Object.keys(PAIRS).join(', ')}` }, { status: 400 });
  const amount = sp.get('amount') ?? pair.amount;
  if (!/^\d{1,30}$/.test(amount)) return NextResponse.json({ error: 'amount is a whole number in the smallest unit' }, { status: 400 });
  try {
    const q = await rh<Record<string, unknown>>(`/v1/quote?chainId=${chainId}&inputToken=${NATIVE}&outputToken=${pair.buy}&amount=${amount}`);
    // the share link unfurls as a card in chat apps and opens the swap for the bought coin
    return NextResponse.json({ ...q, share: `https://api.routerhouse.xyz/s/swap?chain=${chainId}&buy=${pair.buy}` });
  } catch (e) {
    // Pass the API's own code on (BUSY, RATE_LIMITED, NO_ROUTE, SLIPPAGE_TOO_HIGH, ...) with Retry-After when it sent one.
    const x = e as Error & { status?: number; code?: string; retryAfter?: number };
    const busy = x.status === 429 || x.status === 503;
    return NextResponse.json({ error: x.message, code: x.code ?? null, retryAfter: x.retryAfter ?? null }, { status: x.status && (x.status < 500 || busy) ? x.status : 502, headers: busy && x.retryAfter ? { 'retry-after': String(x.retryAfter) } : {} });
  }
}
