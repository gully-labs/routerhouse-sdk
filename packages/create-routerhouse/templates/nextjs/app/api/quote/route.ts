import { NextResponse } from 'next/server';
import { rh } from '../../../lib/routerhouse';

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const NATIVE = '0x0000000000000000000000000000000000000000';

/** GET /api/quote?amount=<wei>: a Base ETH -> USDC quote, called from your server with your key. */
export async function GET(req: Request) {
  const amount = new URL(req.url).searchParams.get('amount') ?? '1000000000000000';
  if (!/^\d{1,30}$/.test(amount)) return NextResponse.json({ error: 'amount is a whole number of wei' }, { status: 400 });
  try {
    const q = await rh(`/v1/quote?chainId=8453&inputToken=${NATIVE}&outputToken=${USDC_BASE}&amount=${amount}`);
    return NextResponse.json(q);
  } catch (e) {
    const x = e as Error & { status?: number };
    return NextResponse.json({ error: x.message }, { status: x.status && x.status < 500 ? x.status : 502 });
  }
}
