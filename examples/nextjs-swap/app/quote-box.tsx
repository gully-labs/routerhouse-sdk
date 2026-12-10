'use client';
import { useState } from 'react';

type Q = { outAmount: string; route: { venue: string }; venues: { name: string; outAmount: string; netOutAmount?: string; chosen: boolean }[]; ranking?: { basis: string; text: string } };

export function QuoteBox() {
  const [q, setQ] = useState<Q | null>(null);
  const [err, setErr] = useState('');
  async function run() {
    setErr(''); setQ(null);
    const r = await fetch('/api/quote?amount=1000000000000000');
    const j = await r.json();
    if (!r.ok) setErr(j.error ?? 'No quote'); else setQ(j);
  }
  return (
    <section>
      <button onClick={run} style={{ padding: '10px 16px' }}>Quote 0.001 ETH → USDC on Base (server route)</button>
      {err && <p>{err}</p>}
      {q && (<ul>{q.venues.map((v) => <li key={v.name}>{v.chosen ? '✅ ' : ''}{v.name}: {(Number(v.netOutAmount ?? v.outAmount) / 1e6).toFixed(4)} USDC after network fee</li>)}</ul>)}
      {q?.ranking && <p style={{ fontSize: 12, opacity: 0.75 }}>{q.ranking.text}</p>}
    </section>
  );
}
