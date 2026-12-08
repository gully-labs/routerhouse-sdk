import { createElement, useEffect, useRef } from 'react';
import type { TokenInfo } from '@routerhouse/sdk';
import { defineRouterHouseSwap } from './element.js';

export interface RouterHouseSwapProps {
  chain?: number; sell?: string; buy?: string; amount?: string; apiKey?: string; baseUrl?: string;
  theme?: 'dark' | 'light'; accent?: 'ember' | 'lime' | 'rail';
  tokens?: Record<number, TokenInfo[]>;
  onQuote?(e: CustomEvent): void; onSent?(e: CustomEvent): void; onError?(e: CustomEvent): void;
  className?: string; style?: Record<string, string | number>;
}

/** React wrapper of <routerhouse-swap>. */
export function RouterHouseSwap(p: RouterHouseSwapProps) {
  defineRouterHouseSwap();
  const ref = useRef<HTMLElement & { tokens?: Record<number, TokenInfo[]> }>(null);
  useEffect(() => { if (ref.current && p.tokens) { ref.current.tokens = p.tokens; ref.current.setAttribute('chain', String(p.chain ?? 8453)); } }, [p.tokens]);
  useEffect(() => {
    const n = ref.current; if (!n) return;
    const pairs: Array<[string, ((e: CustomEvent) => void) | undefined]> = [['routerhouse:quote', p.onQuote], ['routerhouse:sent', p.onSent], ['routerhouse:error', p.onError]];
    const ls = pairs.filter(([, f]) => f).map(([k, f]) => { const h = (e: Event) => f!(e as CustomEvent); n.addEventListener(k, h); return () => n.removeEventListener(k, h); });
    return () => ls.forEach((x) => x());
  }, [p.onQuote, p.onSent, p.onError]);
  const attrs: Record<string, string | undefined> = { chain: p.chain !== undefined ? String(p.chain) : undefined, sell: p.sell, buy: p.buy, amount: p.amount, 'api-key': p.apiKey, 'base-url': p.baseUrl, theme: p.theme, accent: p.accent };
  return createElement('routerhouse-swap', { ref, class: p.className, style: p.style, ...Object.fromEntries(Object.entries(attrs).filter(([, v]) => v !== undefined)) });
}
