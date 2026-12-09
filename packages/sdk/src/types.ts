// Types for the RouterHouse Order API v1 (https://api.routerhouse.xyz/openapi.json). Amounts are decimal strings in the
// token's smallest unit, never JS numbers.
export type Address = `0x${string}`;
export type Hex = `0x${string}`;

/**
 * Chain ids RouterHouse served when this SDK was built, for autocomplete only. The live list is `client.getChains()`:
 * any chain the API serves works by its id, with or without an entry here.
 */
export const CHAIN_IDS = { base: 8453, bnb: 56, robinhood: 4663, elysium: 99901, anubis: 6714 } as const;
export type ChainId = (typeof CHAIN_IDS)[keyof typeof CHAIN_IDS] | number;

/** The native coin, as RouterHouse writes it. 0xEeee...EEeE is accepted too. */
export const NATIVE: Address = '0x0000000000000000000000000000000000000000';

export interface QuoteParams {
  chainId: ChainId;
  inputToken: Address;
  outputToken: Address;
  /** Exact input, smallest unit (bigint or decimal string). */
  amount: bigint | string;
  /** Basis points, or "auto" (default: 2 x price impact + 30 bps, 30..300). */
  slippageBps?: number | 'auto';
  /** Venue ids to allow (see venues()). */
  venues?: string[];
  /** Venue ids to leave out. */
  excludeVenues?: string[];
  /**
   * Your app's fee: 1..100 basis points (at most 1 %) of what the venue consumes, taken from the input and paid to
   * `integrator` in the same transaction. Open only on chains where `chains()` lists `integratorFees.open`
   * (RouterHouse FillRouter v2); elsewhere the API answers NOT_SUPPORTED_YET.
   */
  integratorFeeBps?: number;
  /** Who receives your fee. Required with `integratorFeeBps`. */
  integrator?: Address;
  /** @deprecated alias of `integratorFeeBps`. */
  platformFeeBps?: number;
  /** @deprecated alias of `integrator`. */
  feeRecipient?: Address;
  /** Private mode: the call is counted with no chain and no dollar figure, and the answer is never cached. */
  private?: boolean;
}

export interface OrderParams extends QuoteParams {
  /** The wallet that signs and sends; the transaction is simulated from it. */
  taker: Address;
  /** Who receives the output (default: the taker). */
  recipient?: Address;
}

export interface VenueQuote {
  venue: string;
  name: string;
  /** Display only (e.g. "Official DEX of Gully Chain"). Never used to pick a route. */
  label?: string;
  via: 'gully-core-pools' | 'fill-router' | string;
  outAmount: string;
  gasCostInOutputToken: string;
  netOutAmount: string;
  chosen: boolean;
  vsChosenBps: number | null;
}

export interface Quote {
  chainId: number;
  inputToken: Address;
  outputToken: Address;
  inAmount: string;
  outAmount: string;
  minOutAmount: string;
  slippageBps: number;
  slippageMode: 'auto' | 'fixed';
  slippageRule?: string;
  priceImpactBps: number | null;
  route: { venue: string; via: string; contract: Address; legs: Array<{ venue: string; shareBps: number; inAmount: string; outAmount: string; hops: unknown[] }> };
  /** Every route the router compared, best net output first. Always present. */
  venues: VenueQuote[];
  routerFee: { bps: number | null; amount: string; token: Address; readFrom: Address | null; note: string };
  /** Your app's fee on this quote: `supported: true` with the numbers when you asked for one on a chain where it is open. */
  platformFee:
    | { supported: false; note: string }
    | { supported: true; bps: number; amount: string; token: Address; recipient: Address; note: string };
  gas: { estimate: string; priceWei: string; costNative: string };
  blockNumber: string | null;
  quotedAt: string | null;
  expiresAt: string | null;
  requestId: string | null;
  filtered?: string;
  notes: string[];
  /** The route judged against an independent price. A `refuse` verdict means /v1/order builds no transaction. */
  fairPrice: FairPrice;
  /** Pre-sign checks in plain words. A clean result is "no red flags found", never "safe". */
  safety: Safety;
  /** false when the fair-price rule refuses the route or a token is a tokenised stock: no transaction is built. */
  tradable: boolean;
  tradableReason: string | null;
}

export interface ReferenceSide {
  token: Address;
  symbol: string;
  source: 'cairn' | 'chainlink' | 'reference-chainlink' | 'coingecko' | 'stable' | (string & {});
  label: string;
  /** null when read from a Chainlink feed (used in the check, not republished). */
  usd: number | null;
  uncertaintyBps: number;
  updatedAt: number | null;
}

export interface FairPrice {
  verdict: 'ok' | 'warn' | 'refuse' | 'none';
  code: 'within-band' | 'gap-warn' | 'gap-refuse' | 'reference-mismatch' | 'no-reference' | 'no-effective-price' | (string & {});
  /** > 0: the route gives you less than the reference (fees and price impact included); < 0: more. */
  deviationBps: number | null;
  thresholds?: { warnBps: number; refuseBps: number; sanityBps: number };
  reference?: { price: string | null; priceUnit: string; priceWithheld?: string; uncertaintyBps: number; input: ReferenceSide; output: ReferenceSide } | null;
  text: string;
}

export interface SafetyRisk {
  level: 'info' | 'caution' | 'risk';
  code: 'test-token' | 'stock-token' | 'thin' | 'transfer-tax' | 'sell-blocked' | 'transfer-tax-input' | 'sell-blocked-input' | 'no-sell-route' | 'round-trip-loss' | (string & {});
  text: string;
}

export interface SafetyTokenFacts {
  address: Address;
  testToken: string | null;
  stock: boolean;
  transfer: { status: 'ok' | 'tax' | 'sell-blocked' | 'not-simulated' | 'not-checked' | 'skipped' | (string & {}); buyTaxBps?: number | null; sellTaxBps?: number | null; text: string; [k: string]: unknown } | null;
}

export interface Safety {
  summary: 'risk' | 'caution' | 'no-red-flags' | 'reference-token' | 'not-checked';
  summaryText: string;
  risks: SafetyRisk[];
  outputToken: SafetyTokenFacts & {
    sellBack: { status: 'ok' | 'high-loss' | 'no-route' | 'not-checked' | 'skipped' | (string & {}); roundTripLossBps: number | null; text: string; [k: string]: unknown } | null;
    liquidity: { pool: Address; usd: number | null; thin: boolean | null; text: string; [k: string]: unknown } | null;
  };
  inputToken: SafetyTokenFacts;
}

/** The issuer's rules for a tokenised stock (from the Gully Core SDK's verified stock record). */
export interface WrapperFacts {
  issuer: string;
  ticker: string;
  proxy: string;
  verifiedAt: string;
  rebasing: boolean;
  holderRestrictions: { allowlist: boolean; blocklist: boolean; pause: boolean; issuerBurn: boolean };
  upgradeable: boolean;
  uiMultiplier: boolean;
  wrapper: Record<string, unknown> | null;
  lines: string[];
  source: string;
}

export interface StockListItem {
  address: Address;
  symbol: string;
  ticker: string;
  decimals: number;
  issuer: string;
  rebasing: boolean;
  quoted: boolean;
  excludedReason: string | null;
  wrapper: WrapperFacts | null;
}

/** Tokenised stocks on a chain. Quotes only: stock trading through RouterHouse opens after audit and counsel. */
export interface StockList {
  chainId: number;
  tradable: false;
  tradableReason: string;
  stocks: StockListItem[];
  notes: string[];
}

export interface StockQuoteParams {
  chainId: ChainId;
  /** The stock token (see stocks()). */
  token: Address;
  side?: 'buy' | 'sell';
  /** Trade size in dollars (default 100). */
  amountUsd?: number;
}

export interface StockQuote {
  chainId: number;
  token: { address: Address; symbol?: string; decimals?: number; [k: string]: unknown };
  wrapper: WrapperFacts | null;
  side: 'buy' | 'sell';
  amountUsd: number;
  inputToken: Address;
  outputToken: Address;
  inAmount: string;
  outAmount: string;
  quotedWith: Record<string, unknown> | null;
  route: Record<string, unknown> | null;
  venues: Array<{ venue: string; name: string; gullyCore: boolean; routerFeeBps: number | null; outAmount: string; effectiveUsd: number | null; deviationBps: number | null; best: boolean }>;
  routerFee: Record<string, unknown> | null;
  /** Dollars per share-token the route trades at, router fee included. */
  effectiveUsd: number | null;
  reference: { basis: 'official' | 'last-close' | 'perp-implied' | 'none'; usd: number | null; usdWithheld?: string; uncertaintyBps: number | null; updatedAt: number | null; feed?: string; label?: string };
  deviationBps: number | null;
  fairPrice: { verdict: 'ok' | 'warn' | 'refuse' | 'none'; code: string; text: string; thresholds?: Record<string, number> };
  market: { state: 'open' | 'closed' | 'unknown'; session: string | null };
  priceImpactBps: number | null;
  blockNumber: string | null;
  tradable: false;
  tradableReason: string;
  notes: string[];
  readAt: number;
}

export interface Transaction {
  chainId: number;
  from?: Address;
  to: Address;
  data: Hex;
  value: string;
  gas?: string | null;
}

export interface ApprovalStep {
  kind: 'erc20-approve' | 'permit2-approve' | (string & {});
  token: Address;
  spender: Address;
  amount: string | null;
  transaction: Transaction;
}

export interface Order extends Quote {
  taker: Address;
  recipient: Address;
  deadline: number | null;
  /** Send these first when present; then ask order() again. transaction is null until then. */
  approvals: ApprovalStep[];
  transaction: Transaction | null;
  simulated: boolean;
  next: string;
}

export interface Chain {
  chainId: number;
  name: string;
  family: string;
  nativeToken: string;
  status: 'live' | 'unavailable';
  venues: number | null;
  outsideVenues: number | null;
  routerFeeBps: number | null;
  gullyCorePoolFeeBps: number;
  fillRouter: { address: Address | null; audited: false } | null;
  /** Set when the entry comes from the list built into the SDK because the API could not be reached. */
  fallback?: true;
}

export interface Venue {
  id: string;
  name: string;
  /** Display only. Never used to pick a route. */
  label?: string;
  kind: string;
  via: string;
  contract: Address;
  enabled: boolean;
  routerFeeBps: number | null;
}

export interface VenueList {
  chainId: number;
  routers: { gullyCorePools: Address | null; fillRouter: Address | null; fillRouterAudited: false };
  routerFeeBps: number | null;
  venues: Venue[];
  notes: string[];
}

export interface TxStatus {
  chainId: number;
  tx: Hex;
  status: 'pending' | 'success' | 'reverted' | 'not_found';
  blockNumber: number | null;
  confirmations: number;
  from: Address | null;
  to: Address | null;
  via: string | null;
  routedByRouterHouse?: boolean;
  gasUsed?: string;
  effectiveGasPriceWei?: string | null;
  explorerUrl: string | null;
}

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
  tier: string | null;
}
