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
  /** Integrator fee. NOT SUPPORTED YET: the API refuses any value above 0 with NOT_SUPPORTED_YET (it needs FillRouter v2). */
  platformFeeBps?: number;
  /** Integrator fee recipient. NOT SUPPORTED YET (see platformFeeBps). */
  feeRecipient?: Address;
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
  platformFee: { supported: false; note: string };
  gas: { estimate: string; priceWei: string; costNative: string };
  blockNumber: string | null;
  quotedAt: string | null;
  expiresAt: string | null;
  requestId: string | null;
  filtered?: string;
  notes: string[];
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
