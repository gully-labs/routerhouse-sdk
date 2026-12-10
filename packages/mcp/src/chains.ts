/**
 * Chains and tokens the plain-language order parser knows by name. Addresses come from @routerhouse/sdk DEFAULT_TOKENS
 * (the router's own connector tokens). Anything else must be given as an address: a symbol not in this table is
 * refused, never guessed (symbols are not unique on chain).
 */
import { DEFAULT_TOKENS, FALLBACK_CHAINS } from '@routerhouse/sdk';

export const NATIVE = '0x0000000000000000000000000000000000000000';

export interface KnownToken {
  symbol: string;
  address: string;
  decimals: number;
  /** A US-dollar stablecoin: "$50 of USDC" means 50 USDC. Nothing else is treated as $1. */
  usdStable?: boolean;
  native?: boolean;
  aliases?: string[];
}

export interface ParserChain {
  chainId: number;
  name: string;
  aliases: string[];
  tokens: KnownToken[];
}

const STABLES = new Set(['USDC', 'USDT', 'USDG', 'DAI']);
const EXTRA_ALIASES: Record<number, string[]> = {
  8453: ['base'],
  56: ['bnb', 'bnb chain', 'bsc', 'bnb smart chain', 'binance smart chain'],
  4663: ['robinhood', 'robinhood chain'],
  99901: ['elysium', 'kinetiq', 'kinetiq elysium'],
  6714: ['anubis'],
};
const TOKEN_ALIASES: Record<string, string[]> = { ETH: ['ether'] };

export const PARSER_CHAINS: ParserChain[] = FALLBACK_CHAINS.filter((c) => c.family === 'evm').map((c) => ({
  chainId: c.chainId,
  name: c.name,
  aliases: [...new Set([c.name.toLowerCase(), ...(EXTRA_ALIASES[c.chainId] ?? [])])],
  tokens: (DEFAULT_TOKENS[c.chainId] ?? [{ address: NATIVE, symbol: c.nativeToken, decimals: 18 }]).map((t) => ({
    symbol: t.symbol.toUpperCase(),
    address: t.address,
    decimals: t.decimals,
    ...(t.address === NATIVE ? { native: true } : {}),
    // gasDAI on Anubis is a gas coin, not a dollar: only the plain stablecoin symbols count
    ...(STABLES.has(t.symbol.toUpperCase()) ? { usdStable: true } : {}),
    ...(TOKEN_ALIASES[t.symbol.toUpperCase()] ? { aliases: TOKEN_ALIASES[t.symbol.toUpperCase()] } : {}),
  })),
}));

export const parserChain = (id: number) => PARSER_CHAINS.find((c) => c.chainId === id);

export function knownToken(chainId: number, address: string): KnownToken | undefined {
  return parserChain(chainId)?.tokens.find((t) => t.address.toLowerCase() === address.toLowerCase());
}
