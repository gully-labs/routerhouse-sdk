/**
 * Plain-words explanation of a RouterHouse quote. Fixed templates over the API's own answer: no model, no ranking of
 * its own, no advice. Every number comes from the quote.
 */
import { formatUnits, type Quote } from '@routerhouse/sdk';

export interface TokenLabel { symbol: string; decimals: number | null }

const pct = (bps: number) => `${(bps / 100).toFixed(2).replace(/\.?0+$/, '')} %`;
export const fmt = (raw: string | null | undefined, t: TokenLabel): string =>
  raw === null || raw === undefined ? 'n/a' : t.decimals === null ? `${raw} (smallest units of ${t.symbol})` : `${formatUnits(raw, t.decimals)} ${t.symbol}`;

export function explainQuote(q: Quote, chainName: string, tin: TokenLabel, tout: TokenLabel): string[] {
  const lines: string[] = [];
  const n = q.venues.length;
  const chosen = q.venues.find((v) => v.chosen);
  const name = chosen?.name ?? q.route.venue;
  const viaPools = q.route.via === 'gully-core-pools';
  lines.push(
    `RouterHouse compared ${n} route${n === 1 ? '' : 's'} on ${chainName} and chose ${name}` +
      (viaPools ? ' (Gully Core pools: no router fee).' : ` (through the fill router: a ${q.routerFee.bps ?? '?'} bps router fee is taken from the input before the swap).`),
  );
  lines.push(`You send ${fmt(q.inAmount, tin)}. You get about ${fmt(q.outAmount, tout)}, and at least ${fmt(q.minOutAmount, tout)} or the swap fails (slippage ${pct(q.slippageBps)}${q.slippageMode === 'auto' ? ', auto rule' : ''}).`);
  if (q.priceImpactBps !== null) lines.push(`Price impact: ${pct(q.priceImpactBps)}.`);
  if (chosen && n > 1) {
    const others = q.venues.filter((v) => !v.chosen);
    const next = others[0];
    if (next) {
      const diff = BigInt(chosen.netOutAmount) - BigInt(next.netOutAmount);
      lines.push(`Routes are ranked on the amount out after each route's network fee. The next best, ${next.name}, would give ${fmt(diff.toString(), tout)} less after its network fee.`);
    }
    const higherGross = others.filter((v) => BigInt(v.outAmount) > BigInt(chosen.outAmount));
    if (higherGross.length) lines.push(`${higherGross.map((v) => v.name).join(', ')} quoted more before network fees, but less after them.`);
  } else if (n === 1) {
    lines.push('Only one route could fill this trade.');
  }
  if (q.fairPrice) lines.push(`Fair price (${q.fairPrice.verdict}): ${q.fairPrice.text}`);
  if (q.safety) {
    lines.push(`Checks: ${q.safety.summaryText}`);
    for (const r of q.safety.risks ?? []) lines.push(`${r.level === 'risk' ? 'Risk' : r.level === 'caution' ? 'Caution' : 'Note'}: ${r.text}`);
    for (const c of q.safety.notChecked ?? []) lines.push(`Not checked: ${c.text}`);
  }
  if (q.tradable === false) lines.push(`No transaction is built for this route: ${q.tradableReason ?? 'not tradable'}.`);
  if (q.expiresAt) lines.push(`The quote is good until ${new Date(Number(q.expiresAt) * 1000).toISOString()}; ask again after that.`);
  lines.push("The route was picked by the router's fixed rules, not by AI. A quote is information, not advice.");
  return lines;
}
