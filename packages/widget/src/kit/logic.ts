// Pure rules behind the Kit components (no DOM), exported so apps and tests can use the same decisions.
import type { Chain, ChainIdentity, Quote, Safety, TokenInfo, TxStatus } from '@routerhouse/sdk';

/** A token as the picker lists it: the SDK token plus optional token-list fields. */
export type KitToken = TokenInfo & { name?: string; logoURI?: string; liquidityUsd?: number | null };

/** Liquidity under this many dollars gets the Thin chip. */
export const THIN_USD = 500;

const TESTNET_IDS = new Set([485590, 421614, 84532, 97, 11155111, 46630, 17000, 998]);
/** Test networks never appear in the Kit's pickers. */
export function isTestnetChain(c: { chainId: number; name?: string; testnet?: boolean }): boolean {
  return c.testnet === true || TESTNET_IDS.has(c.chainId) || /testnet|sepolia|devnet|goerli|holesky/i.test(c.name ?? '');
}

export type ChainRow = { chainId: number; name: string; nativeToken: string; live: boolean; note: string | null };
/** Chains for the chain picker: test networks dropped; a chain the API lists but does not serve shows "Swaps open soon". */
export function chainRows(chains: ReadonlyArray<(Chain & { chainId: number }) | (ChainIdentity & { status?: string })>): ChainRow[] {
  return chains.filter((c) => !isTestnetChain(c as { chainId: number; name?: string })).map((c) => {
    const live = (c as { status?: string }).status === undefined || (c as { status?: string }).status === 'live';
    return { chainId: c.chainId, name: c.name, nativeToken: c.nativeToken, live, note: live ? null : 'Swaps open soon' };
  });
}

/** Search rule for the token picker: symbol or name starts-with / contains, or an exact address. */
export function matchToken(t: KitToken, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  if (/^0x[0-9a-f]{40}$/.test(s)) return t.address.toLowerCase() === s;
  return t.symbol.toLowerCase().includes(s) || (t.name ?? '').toLowerCase().includes(s);
}

export type Flag = { code: string; level: 'info' | 'warn' | 'bad'; text: string };
const LEVEL: Record<string, Flag['level']> = { info: 'info', caution: 'warn', risk: 'bad' };

/**
 * Flags shown next to a token: Thin (liquidity under $500, from the token's own figure or the quote's safety block)
 * and the safety block's risks for that token, in the API's own words. Never a "safe" mark.
 */
export function tokenFlags(t: KitToken, safety?: Safety | null): Flag[] {
  const out: Flag[] = [];
  const addr = t.address.toLowerCase();
  const isOut = safety?.outputToken?.address?.toLowerCase() === addr;
  const isIn = safety?.inputToken?.address?.toLowerCase() === addr;
  const liq = isOut ? safety!.outputToken.liquidity : null;
  const thin = (typeof t.liquidityUsd === 'number' && t.liquidityUsd < THIN_USD) || liq?.thin === true;
  if (thin) out.push({ code: 'thin', level: 'warn', text: 'Thin' });
  if (isOut || isIn) {
    for (const r of safety!.risks ?? []) {
      if (r.code === 'thin' && thin) continue;
      const forInput = /-input$/.test(r.code);
      if ((isIn && forInput) || (isOut && !forInput)) out.push({ code: r.code, level: LEVEL[r.level] ?? 'info', text: r.text });
    }
  }
  return out;
}

export type Step = 'sent' | 'confirmed' | 'done' | 'failed';
/** Where an order is: sent (not mined yet), confirmed (mined, waiting for `doneAfter` confirmations), done, failed. */
export function statusStep(s: Pick<TxStatus, 'status' | 'confirmations' | 'blockNumber'> | null, doneAfter = 1): { step: Step; terminal: boolean } {
  if (!s || s.status === 'pending' || s.status === 'not_found') return { step: 'sent', terminal: false };
  if (s.status === 'reverted') return { step: 'failed', terminal: true };
  if ((s.confirmations ?? 0) >= Math.max(1, doneAfter)) return { step: 'done', terminal: true };
  return { step: 'confirmed', terminal: false };
}

/**
 * Integrator fee preview. Integrator fees need FillRouter v2, which is live on no chain today: unless the chain is in
 * `v2Chains`, the state is "coming" and no fee figure is presented as chargeable.
 */
export function feeState(bps: number | null, chainId: number, v2Chains: readonly number[], amountUsd?: number | null):
  { state: 'coming' } | { state: 'invalid'; reason: string } | { state: 'preview'; bps: number; feeUsd: number | null } {
  if (!v2Chains.includes(chainId)) return { state: 'coming' };
  if (bps === null || !Number.isInteger(bps) || bps < 0 || bps > 1000) return { state: 'invalid', reason: 'The fee must be a whole number of basis points from 0 to 1000.' };
  const feeUsd = typeof amountUsd === 'number' && amountUsd > 0 ? Math.round(amountUsd * bps) / 10000 : null;
  return { state: 'preview', bps, feeUsd };
}

export function parseChainList(v: string | null | undefined): number[] {
  return (v ?? '').split(/[\s,]+/).map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0);
}

export type Arc = { d: string; width: number; shareBps: number; venue: string; labelY: number };
/** SVG paths for the route's legs: one arc per leg from the input (left) to the output (right), thickness by share. */
export function routeArcs(legs: Quote['route']['legs'], w = 320, h = 96): Arc[] {
  const list = legs.length ? legs : [];
  const mid = h / 2;
  const n = list.length;
  return list.map((l, i) => {
    const off = n === 1 ? 0 : (i - (n - 1) / 2) * Math.min(28, (h - 24) / Math.max(1, n - 1)) * 1.4;
    const cy = mid + off;
    const width = Math.max(2, Math.round((Math.max(0, Math.min(10000, l.shareBps)) / 10000) * 10));
    const d = `M 16 ${mid} C ${w * 0.3} ${mid} ${w * 0.3} ${cy} ${w / 2} ${cy} S ${w * 0.7} ${mid} ${w - 16} ${mid}`;
    return { d, width, shareBps: l.shareBps, venue: l.venue, labelY: off > 0 ? cy + 16 : cy - 8 };
  });
}
