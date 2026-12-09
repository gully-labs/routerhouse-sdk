// The ONE place the RouterHouse Kit looks up token, venue and chain logos (the shared seam). Every Kit component asks
// these functions; nothing else builds a logo URL. Today nothing is configured, so the Kit draws a neutral letterless
// glyph (never letters). When the RouterHouse token-icon service ships, it is plugged in here once, for every
// component, with configureIcons({ token, venue, chain }) or by replacing the default resolvers below.
//
// Rules kept here: only https: URLs and data:image/(png|svg+xml|webp|jpeg) URLs are used; anything else (javascript:,
// http:, relative paths) is dropped and the glyph is drawn instead. A token object may carry its own `logoURI`
// (token-list standard); it is checked by the same rule and wins over the resolver.

export type TokenIconResolver = (chainId: number, address: string) => string | null | undefined;
export type VenueIconResolver = (chainId: number, venueId: string) => string | null | undefined;
export type ChainIconResolver = (chainId: number) => string | null | undefined;

const none = () => null;
let resolvers: { token: TokenIconResolver; venue: VenueIconResolver; chain: ChainIconResolver } = { token: none, venue: none, chain: none };

/** Plug in a logo source for every Kit component on the page. Pass only the parts you have. */
export function configureIcons(r: { token?: TokenIconResolver; venue?: VenueIconResolver; chain?: ChainIconResolver }): void {
  resolvers = { token: r.token ?? resolvers.token, venue: r.venue ?? resolvers.venue, chain: r.chain ?? resolvers.chain };
}
/** Back to "no logos configured" (glyphs everywhere). */
export function resetIcons(): void { resolvers = { token: none, venue: none, chain: none }; }

/** A logo URL the Kit may load, or null. */
export function safeIconUrl(u: unknown): string | null {
  if (typeof u !== 'string' || u.length > 100000) return null;
  if (/^data:image\/(png|svg\+xml|webp|jpeg);/i.test(u)) return u;
  try { return new URL(u).protocol === 'https:' ? u : null; } catch { return null; }
}

const call = <A extends unknown[]>(f: (...a: A) => string | null | undefined, ...a: A) => { try { return safeIconUrl(f(...a)); } catch { return null; } };

export function tokenIconUrl(chainId: number, address: string, logoURI?: string | null): string | null {
  return safeIconUrl(logoURI) ?? call(resolvers.token, chainId, address.toLowerCase());
}
export function venueIconUrl(chainId: number, venueId: string): string | null { return call(resolvers.venue, chainId, venueId); }
export function chainIconUrl(chainId: number): string | null { return call(resolvers.chain, chainId); }
