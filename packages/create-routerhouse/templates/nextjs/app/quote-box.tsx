'use client';
import { useState } from 'react';

type Venue = { name: string; outAmount: string; netOutAmount?: string; chosen?: boolean };
type Q = { outAmount: string; minOutAmount: string; route: { venue: string }; venues: Venue[]; ranking?: { basis: string; text: string }; fairPrice?: { verdict: string; text: string }; safety?: { summary: string; summaryText?: string }; tradable?: boolean; tradableReason?: string | null; share: string };

const CHAINS = [
  { id: '8453', name: 'Base', label: '0.001 ETH', symbol: 'USDC', decimals: 6 },
  { id: '56', name: 'BNB Chain', label: '0.01 BNB', symbol: 'USDT', decimals: 18 },
  { id: '4663', name: 'Robinhood Chain', label: '0.001 ETH', symbol: 'USDG', decimals: 6 },
  { id: '99901', name: 'Kinetiq Elysium', label: '0.01 HYPE', symbol: 'USDC', decimals: 6 },
];
const net = (v: Venue) => BigInt(v.netOutAmount ?? v.outAmount);

export function QuoteBox() {
  const [chain, setChain] = useState(CHAINS[0]);
  const [q, setQ] = useState<Q | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function run() {
    setErr(''); setQ(null); setBusy(true);
    try {
      const r = await fetch(`/api/quote?chainId=${chain.id}`);
      const j = await r.json();
      if (r.ok) setQ(j);
      else if (j.code === 'BUSY' || j.code === 'RATE_LIMITED') setErr(`RouterHouse is busy right now.${j.retryAfter ? ` Try again in ${Math.ceil(j.retryAfter)} s.` : ''}`);
      else setErr(`No quote: ${j.code ?? ''} ${j.error ?? ''}`);
    } catch { setErr('No quote: the server route did not answer.'); } finally { setBusy(false); }
  }
  const u = (raw: string | bigint) => (Number(raw) / 10 ** chain.decimals).toFixed(4);
  // The router ranks on netOutAmount (amount out minus that route's network fee): sort and show that figure.
  const rows = q ? [...q.venues].sort((a, b) => (net(b) > net(a) ? 1 : net(b) < net(a) ? -1 : 0)) : [];
  return (
    <section style={{ display: 'grid', gap: 12 }}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Chain
        <select value={chain.id} onChange={(e) => { setChain(CHAINS.find((c) => c.id === e.target.value) ?? CHAINS[0]); setQ(null); setErr(''); }} style={{ minHeight: 44, padding: '0 12px' }}>
          {CHAINS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <button onClick={run} disabled={busy} style={{ minHeight: 44, padding: '10px 16px' }}>{busy ? 'Asking…' : `Quote ${chain.label} → ${chain.symbol} on ${chain.name} (server route)`}</button>
      {err && <p role="alert">{err}</p>}
      {q && (<>
        <p>{chain.label} → {u(q.outAmount)} {chain.symbol} via {q.route.venue} (at least {u(q.minOutAmount)})</p>
        <ul>{rows.map((v) => <li key={v.name}>{v.chosen ? '✅ ' : ''}{v.name}: {u(net(v))} {chain.symbol} after network fee</li>)}</ul>
        {q.ranking && <p style={{ fontSize: 12, opacity: 0.75 }}>{q.ranking.text}</p>}
        {q.fairPrice && <p style={{ fontSize: 13 }}>Fair price: {q.fairPrice.verdict}. {q.fairPrice.text}</p>}
        {q.safety && <p style={{ fontSize: 13 }}>Checks: {q.safety.summary}. {q.safety.summaryText}</p>}
        {q.tradable === false && <p style={{ fontSize: 13 }}>No order can be built: {q.tradableReason}</p>}
        <p><a href={q.share} target="_blank" rel="noopener">Share card</a></p>
      </>)}
    </section>
  );
}
