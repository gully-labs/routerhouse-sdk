import { NextResponse } from 'next/server';
import { verifyWebhook } from '../../../lib/routerhouse';

/**
 * POST /api/routerhouse-webhook: order.filled / order.failed / order.expired from RouterHouse.
 * Register this URL in the dashboard (https://app.routerhouse.xyz/dashboard/#webhooks) and put the secret in
 * ROUTERHOUSE_WEBHOOK_SECRET. Keep event ids you handled: retries reuse the id.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.ROUTERHOUSE_WEBHOOK_SECRET ?? '';
  if (!secret || !verifyWebhook(raw, req.headers.get('routerhouse-signature'), secret)) return NextResponse.json({ error: 'bad signature' }, { status: 401 });
  const ev = JSON.parse(raw) as { id: string; type: string; data: { orderId: string; tx: string | null } };
  console.log(ev.type, ev.data.orderId, ev.data.tx);
  return NextResponse.json({ ok: true });
}
