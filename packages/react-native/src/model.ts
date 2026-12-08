// The swap sheet's logic without any React Native import (so it is testable in Node).
import { parseUnits, formatUnits, bps, type Quote, type TokenInfo } from '@routerhouse/sdk';

export interface SheetFacts {
  out: string; atLeast: string; protection: string; route: string; routerFee: string;
  venues: Array<{ name: string; out: string; note: string; chosen: boolean }>;
  /** Fair-price verdict and safety lines, shown before anything is signed. */
  checks: Array<{ level: 'ok' | 'warn' | 'bad'; text: string }>;
  /** false: the sheet shows why and does not offer the swap. */
  tradable: boolean;
  blockedReason: string | null;
}

export function amountRaw(text: string, token: TokenInfo): bigint | null {
  try { const r = parseUnits(text, token.decimals); return r > 0n ? r : null; } catch { return null; }
}

export function factsOf(q: Quote, buy: TokenInfo): SheetFacts {
  return {
    out: formatUnits(q.outAmount, buy.decimals),
    atLeast: `${formatUnits(q.minOutAmount, buy.decimals)} ${buy.symbol}`,
    protection: bps(q.slippageBps) + (q.slippageMode === 'auto' ? ' (auto)' : ''),
    route: q.venues.find((v) => v.chosen)?.name ?? q.route.venue,
    routerFee: q.routerFee.bps === 0 ? 'none (Gully Core pools)' : bps(q.routerFee.bps),
    venues: q.venues.slice(0, 4).map((v) => ({ name: v.name, out: formatUnits(v.outAmount, buy.decimals, 4), note: v.chosen ? 'route' : v.vsChosenBps === null ? '' : `${(v.vsChosenBps / 100).toFixed(2)}%`, chosen: v.chosen })),
    checks: checksOf(q),
    tradable: q.tradable !== false && q.fairPrice?.verdict !== 'refuse',
    blockedReason: q.tradable === false || q.fairPrice?.verdict === 'refuse' ? q.tradableReason ?? q.fairPrice?.text ?? 'Not tradable' : null,
  };
}

/** The fair-price verdict and the safety checks, in the API's own words. */
export function checksOf(q: Partial<Pick<Quote, 'fairPrice' | 'safety'>>): SheetFacts['checks'] {
  const out: SheetFacts['checks'] = [];
  const fp = q.fairPrice;
  if (fp) out.push({ level: fp.verdict === 'refuse' ? 'bad' : fp.verdict === 'warn' ? 'warn' : 'ok', text: fp.text });
  const sf = q.safety;
  if (sf) {
    out.push({ level: sf.summary === 'risk' ? 'bad' : sf.summary === 'caution' ? 'warn' : 'ok', text: sf.summaryText });
    for (const r of (sf.risks ?? []).slice(0, 3)) out.push({ level: r.level === 'risk' ? 'bad' : r.level === 'caution' ? 'warn' : 'ok', text: r.text });
  }
  return out;
}

/** The kit's dark and light colours (RouterHouse kit tokens, PROPOSAL until the owner approves the kit). */
export const THEMES = {
  dark: { bg: '#0F0E0B', surface: '#181611', surface2: '#211E17', line: '#332F25', ink: '#FEF4E3', ink2: '#E6DAC3', muted: '#B5AA94', accent: '#FD7716', onAccent: '#0F0E0B', up: '#5BC26A', down: '#FF5C73' },
  light: { bg: '#FBF5E9', surface: '#FFFDF8', surface2: '#F4EAD6', line: '#E2D5BC', ink: '#0F0E0B', ink2: '#3B372D', muted: '#645C4E', accent: '#FD7716', onAccent: '#0F0E0B', up: '#296D2D', down: '#C81E3A' },
} as const;
