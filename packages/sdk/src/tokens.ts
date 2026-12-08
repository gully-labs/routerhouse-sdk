import type { Address } from './types.js';

export interface TokenInfo { address: Address; symbol: string; decimals: number }

/** A few tokens per chain so a widget or CLI can start without a token list. Read from the Gully Core price service's
 * quote-token table (2026-12-08); Robinhood USDG from Gully Pay's mainnet record. Pass your own list for anything else. */
export const DEFAULT_TOKENS: Record<number, TokenInfo[]> = {
  8453: [
    { address: '0x0000000000000000000000000000000000000000', symbol: 'ETH', decimals: 18 },
    { address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', symbol: 'USDC', decimals: 6 },
    { address: '0x4200000000000000000000000000000000000006', symbol: 'WETH', decimals: 18 },
  ],
  56: [
    { address: '0x0000000000000000000000000000000000000000', symbol: 'BNB', decimals: 18 },
    { address: '0x55d398326f99059ff775485246999027b3197955', symbol: 'USDT', decimals: 18 },
    { address: '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d', symbol: 'USDC', decimals: 18 },
    { address: '0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c', symbol: 'WBNB', decimals: 18 },
  ],
  4663: [
    { address: '0x0000000000000000000000000000000000000000', symbol: 'ETH', decimals: 18 },
    { address: '0x5fc5360d0400a0fd4f2af552add042d716f1d168', symbol: 'USDG', decimals: 6 },
    { address: '0x0bd7d308f8e1639fab988df18a8011f41eacad73', symbol: 'WETH', decimals: 18 },
  ],
  99901: [
    { address: '0x0000000000000000000000000000000000000000', symbol: 'HYPE', decimals: 18 },
    { address: '0xceeb06009b870430ac2872e3ba875ab6a9ab6699', symbol: 'WHYPE', decimals: 18 },
  ],
  6714: [
    { address: '0x0000000000000000000000000000000000000000', symbol: 'gasDAI', decimals: 18 },
    { address: '0x83fd06f0846d9d90b3016bf670efe2e0b11cde14', symbol: 'DAI', decimals: 18 },
  ],
};

export const CHAIN_NAMES: Record<number, string> = { 8453: 'Base', 56: 'BNB Chain', 4663: 'Robinhood Chain', 99901: 'Kinetiq Elysium', 6714: 'Anubis' };

/** Resolve "ETH", "usdc" or an address on a chain. */
export function resolveToken(chainId: number, s: string): TokenInfo | null {
  const list = DEFAULT_TOKENS[chainId] ?? [];
  if (/^0x[0-9a-fA-F]{40}$/.test(s)) return list.find((t) => t.address.toLowerCase() === s.toLowerCase()) ?? null;
  return list.find((t) => t.symbol.toLowerCase() === s.toLowerCase()) ?? null;
}
