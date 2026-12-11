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

/** Solana on RouterHouse: pass chainId "solana" with base58 mints (see SolanaQuoteParams). */
export const SOLANA = 'solana' as const;
export type SolanaChainId = typeof SOLANA;
/** Wrapped SOL mint: the native coin on Solana as RouterHouse writes it. */
export const SOL_MINT = 'So11111111111111111111111111111111111111112';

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
   * NOT OPEN YET on EVM chains. Your app's fee, 1..100 basis points, paid to `integrator` in the same transaction. It
   * needs RouterHouse FillRouter v2, which is not live: today the API refuses it and the SDK throws a RouterHouseError
   * with code 'NOT_OPEN_YET' (never a silently dropped fee). Sent as the API's `platformFeeBps`. Solana integrator
   * fees (SolanaQuoteParams.platformFeeBps + feeAccount) work today.
   * @experimental
   */
  integratorFeeBps?: number;
  /** NOT OPEN YET on EVM (see integratorFeeBps). Who receives your fee; sent as the API's `feeRecipient`. @experimental */
  integrator?: Address;
  /** NOT OPEN YET on EVM: the API's name for integratorFeeBps. @experimental */
  platformFeeBps?: number;
  /** NOT OPEN YET on EVM: the API's name for integrator. @experimental */
  feeRecipient?: Address;
  /** Private mode: the call is counted with no chain and no dollar figure, and the answer is never cached. */
  private?: boolean;
}

export interface OrderParams extends QuoteParams {
  /** The wallet that signs and sends; the transaction is simulated from it. */
  taker: Address;
  /** Who receives the output (default: the taker). */
  recipient?: Address;
  /** The taker is a smart account that confirms several calls at once (EIP-5792): approvals and the swap come back together. */
  batch?: boolean;
}

/** chain "solana": base58 mints, answered by the RouterHouse Solana router. */
export interface SolanaQuoteParams {
  chainId: SolanaChainId;
  /** Base58 mint you sell (SOL_MINT for SOL). */
  inputMint: string;
  /** Base58 mint you buy. */
  outputMint: string;
  /** Exact input, smallest unit (lamports for SOL). */
  amount: bigint | string;
  slippageBps?: number | 'auto';
  /** Venue names to allow, e.g. ['DeepSwap', 'DEEP Curve'] (see venues('solana')). */
  dexes?: string[];
  excludeDexes?: string[];
  /** Integrator fee, 0..1000 bps, paid in the same transaction to feeAccount. Open on Solana today. */
  platformFeeBps?: number;
  /** Token account of the fee mint, or a wallet when the fee mint is SOL. */
  feeAccount?: string;
  platformFeeMode?: 'inputMint' | 'outputMint';
  private?: boolean;
}

export interface SolanaOrderParams extends SolanaQuoteParams {
  /** The base58 wallet that signs and sends. */
  taker: string;
  /**
   * NOT OPEN YET: the live API does not close the account yet. With this option set, order() throws a RouterHouseError
   * with code 'NOT_OPEN_YET' when the answer carries no `closeAccount`, so an order built without the close never
   * passes as "deposit reclaimed". Leave it out to get the order.
   * @experimental
   *
   * Sell all and reclaim the deposit. When the order sells the WHOLE balance of the taker's input token account,
   * that account is closed in the same transaction and its rent deposit returns to the taker as SOL. Free: no fee on
   * the deposit. 'auto' adds the close only when it is safe and fits (the route never changes); true prefers the close
   * (a simpler route may be picked so it fits). The order is never refused because of it: see SolanaOrder.closeAccount.
   */
  closeInputAccount?: boolean | 'auto';
}

/** Why an input token account was not closed (SolanaOrder.closeAccount.reason). */
export type SolanaCloseSkipReason =
  | 'not_full_balance' | 'wrapped_sol_account' | 'account_not_found' | 'not_a_token_account' | 'not_associated_token_account'
  | 'not_account_owner' | 'account_frozen' | 'close_authority_not_owner' | 'withheld_transfer_fees' | 'confidential_balance'
  | 'route_leaves_dust' | 'transaction_too_large' | 'compute_budget_exceeded' | 'simulation_failed'
  | 'balance_not_zero_after_swap' | 'route_not_supported' | (string & {});

/** Present on a Solana order only when closeInputAccount was asked for. */
export interface SolanaCloseAccount {
  requested: true | 'auto';
  /** true: the transaction ends by closing the taker's input token account (destination and authority = the taker). */
  applied: boolean;
  reason?: SolanaCloseSkipReason;
  account?: string;
  tokenProgram?: string;
  /** Lamports that return to the taker when the account is closed; 0 when not applied. */
  rentReclaimLamports: number;
  /** RouterHouse's fee on the returned deposit: always 0. */
  feeLamports: 0;
}

export interface SolanaFee {
  amount: string;
  feeBps: number;
  mode: 'inputMint' | 'outputMint';
  mint: string;
  /** charged; none (Gully Core pool leg); not_configured; no_fee_account (skipped, the swap is unaffected). */
  status: 'charged' | 'none' | 'not_configured' | 'no_fee_account' | (string & {});
  paidAs: 'lamports' | 'token';
}

export interface SolanaQuote {
  chain: SolanaChainId;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  slippageBps: number;
  priceImpactPct?: string;
  routePlan: Array<{ venue?: string; marketKey?: string; inAmount?: string; outAmount?: string; swapInfo?: { label?: string; ammKey?: string; [k: string]: unknown }; [k: string]: unknown }>;
  /** The router fee (0.15 % on legs outside Gully Core pools). */
  gullyFee: SolanaFee | null;
  platformFee: SolanaFee | null;
  requestId?: string | null;
  notes: string[];
}

export interface SolanaOrder extends SolanaQuote {
  /** Base64 versioned transaction for the taker to sign. RouterHouse never signs. */
  transaction: string | null;
  lastValidBlockHeight?: number | null;
  /** Only when closeInputAccount was asked for: whether the input token account is closed, the deposit returned, or why not. */
  closeAccount?: SolanaCloseAccount;
  /** Shortfalls found for this taker (not enough of the input token, or of SOL for fees), when RouterHouse checked. */
  issues?: OrderIssues | null;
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
  /** What the chosen route is ranked on: a venue can list a higher outAmount and still be worse on netOutAmount (its network fee is higher). */
  ranking?: { basis?: 'netOutAmount'; text?: string };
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
  /** Present when a token is stock-linked without a verified wrapper record (found by address list or by its own symbol and name). */
  stockLinked?: Record<string, unknown>;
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
  /** Only with code reference-stale: the feed that has no fresh round. */
  stale?: { feed: string; pair: string; reason: 'stale' | 'paused' | 'missing' | 'unreachable'; updatedAt: number | null; ageSec: number | null };
  /** Only with code reference-depeg: the stablecoin that is more than 1 % off its $1 peg. */
  depeg?: { token: string; symbol: string; usd: number; offBps: number };
  code: 'within-band' | 'reference-stale' | 'reference-depeg' | 'gap-warn' | 'gap-refuse' | 'reference-mismatch' | 'no-reference' | 'no-effective-price' | (string & {});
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
  /** Checks that applied to this trade but did not run for this quote (timed out, could not be simulated, router busy). */
  notChecked?: { check: 'transfer-out' | 'sell-back' | 'transfer-in' | 'liquidity'; text: string }[];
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

/** Tokenised stocks on a chain. `tradable` says whether stock orders are open there right now; orders go through order(). */
export interface StockList {
  chainId: number;
  tradable: boolean;
  tradableReason: string | null;
  /** Plain-words risk line for tokenised stocks; show it next to any stock trade. */
  risk?: string;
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
  /** Whether a stock order can be built for this quote right now (the API's live answer; the spec copy says false). */
  tradable: boolean;
  tradableReason: string | null;
  /** Plain-words risk line for tokenised stocks; show it next to any stock trade. */
  risk?: string;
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
  /** Your order id (with an API key): webhooks and orderState() use it. */
  orderId?: string;
  /** With batch=true: the calls to send as one atomic wallet batch. */
  batch?: { calls: { to: Address; data: Hex; value: string }[] } | null;
  /**
   * What stops this order from running for this taker, when RouterHouse checked it: not enough of the input token
   * (`balance`) or not enough native coin for the network fee (`gas`). When set, `transaction` is null.
   * Older API answers carry no `issues`; executeOrder() then relies on the wallet's own check.
   */
  issues?: OrderIssues | null;
}

/** One shortfall: the token, what the taker holds and what the order needs (base units, as strings). */
export interface OrderIssue {
  token: string;
  have: string;
  need: string;
  /** A plain sentence from the API, when it sends one. */
  message?: string;
  [k: string]: unknown;
}

/** Shortfalls RouterHouse found for this taker before building the transaction. */
export interface OrderIssues {
  balance?: OrderIssue | null;
  gas?: OrderIssue | null;
  [k: string]: unknown;
}

/** One hit of searchTokens(): ranked by pool liquidity. */
export interface TokenSearchHit {
  chainId: number | SolanaChainId;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logo?: string | null;
  /** USD in the deepest pool RouterHouse reads for this token, when known. */
  liquidityUsd?: number | null;
  /** Pool depth under $500. */
  thin?: boolean;
  /** Listed in the RouterHouse venue registry / Gully Core records. */
  listed?: boolean;
  [k: string]: unknown;
}

export interface TokenSearchResult {
  chainId: number | SolanaChainId;
  q: string;
  tokens: TokenSearchHit[];
  [k: string]: unknown;
}

export interface Chain {
  /** A number for EVM chains; "solana" for Solana. */
  chainId: number | SolanaChainId;
  explorer?: string;
  name: string;
  family: string;
  nativeToken: string;
  status: 'live' | 'unavailable';
  venues: number | null;
  outsideVenues: number | null;
  routerFeeBps: number | null;
  gullyCorePoolFeeBps: number;
  fillRouter: { address: Address | null } | null;
  /** EVM chains: whether integrator fees are open there and their cap (absent on Solana, where platformFeeBps + feeAccount work). */
  integratorFees?: { open: boolean; maxBps: number };
  /** Set when the entry comes from the list built into the SDK because the API could not be reached. */
  fallback?: true;
}

export interface Venue {
  id: string;
  name: string;
  /** Display only. Never used to pick a route. */
  label?: string;
  kind: string;
  via: 'gully-core-pools' | 'fill-router' | 'solana-router' | (string & {});
  /** EVM: the contract swaps go through. Solana: the venue's program id (base58). */
  contract: string;
  /** Solana: the venue's program ids. */
  programs?: Record<string, string>;
  /** Solana: used when the caller names no dexes. */
  default?: boolean;
  /** Solana: the venue registry status. testing = routed, with an open point in its written review; off = not routed. */
  status?: 'on' | 'testing' | 'off';
  type?: string;
  graduatesTo?: string;
  enabled: boolean;
  routerFeeBps: number | null;
}

export interface VenueList {
  chainId: number | SolanaChainId;
  routers?: { gullyCorePools: Address | null; fillRouter: Address | null };
  /** Solana: the router fee and whether it is collected. */
  routerFee?: { bps: number; onGullyCorePools: number; collecting: boolean | null };
  routerFeeBps: number | null;
  venues: Venue[];
  notes: string[];
  /** SHA-256 of the venue registry bundle the list was read from. */
  registrySha256?: string;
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
  /** Only with ?orderId= and your key. */
  order?: OrderState | null;
}

/** An order RouterHouse watches for you (with an API key). */
export interface OrderState {
  orderId: string;
  chainId: number;
  state: 'open' | 'filled' | 'failed' | 'expired';
  inputToken: Address;
  outputToken: Address;
  amountIn: string;
  minOutAmount: string;
  /** What the recipient got; null when not readable. */
  outAmount: string | null;
  taker: Address;
  recipient: Address;
  router: Address;
  via: string | null;
  tx: Hex | null;
  blockNumber: number | null;
  /** ms since 1970 */
  deadline: number;
  createdAt: string;
  closedAt: string | null;
}

export type WebhookEventType = 'order.filled' | 'order.failed' | 'order.expired';
export interface WebhookEndpoint {
  id: string;
  url: string;
  events: WebhookEventType[];
  description: string | null;
  active: boolean;
  secretHint: string;
  createdAt: string;
}
export interface WebhookEndpointWithSecret extends WebhookEndpoint {
  /** whsec_... shown once: store it in your server's secrets. */
  secret: string;
  secretNote?: string;
}
export interface WebhookDelivery {
  id: string;
  eventId: string;
  endpointId: string;
  type: string | null;
  orderId: string | null;
  state: 'pending' | 'sending' | 'delivered' | 'failed' | 'cancelled';
  attempts: number;
  nextAttemptAt: string | null;
  lastStatus: number | null;
  lastError: string | null;
  lastAttemptAt: string | null;
  lastMs: number | null;
  createdAt: string;
}
/** The JSON body RouterHouse POSTs to your endpoint. The same id on every retry and resend. */
export interface WebhookEvent {
  id: string;
  type: WebhookEventType | 'webhook.test';
  createdAt: string;
  data: OrderState & { reason?: 'reverted' | 'deadline-passed' | null; explorerUrl?: string | null };
}

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
  tier: string | null;
}

/** An EVM chain from /v1/chains (numeric chain id). */
export type EvmChain = Chain & { chainId: number };
/** True for EVM chains; false for Solana. Use it before code that needs a numeric chain id. */
export function isEvmChain<T extends { chainId: number | string }>(c: T): c is T & { chainId: number } {
  return typeof c.chainId === 'number';
}

// ---- coin facts, prices, wallet views, checks, alerts, follows (read the API reference for every field) -------------

/** Coin facts for a token: what a coin card shows. Money is in USD; `unpriced` means no price could be read. */
export interface TokenFacts {
  chainId: number;
  address: string;
  symbol: string | null;
  name: string | null;
  decimals: number;
  /** https only */
  logo: string | null;
  testToken: string | null;
  priceUsd: number | null;
  price: { usd: number; source: string; text: string } | null;
  unpriced: boolean;
  marketCapUsd: number | null;
  marketCap: Record<string, unknown> | null;
  /** Depth of the pool the route delivers the token from. thin = under $500. */
  liquidity: { usd: number; thin: boolean; pool: string | null; text: string } | null;
  change24hPct: number | null;
  chart: { range: string; points: number[][]; source: string; text: string };
  curve: { onCurve: boolean; venue: string | null; graduatesTo: string | null; routing: 'live' | 'not-listed' | (string & {}); text: string | null };
  route: Record<string, unknown> | null;
  readAt: string;
  notes: string[];
}

export interface Price {
  token: string;
  symbol: string | null;
  decimals: number | null;
  usd: number | null;
  fresh: boolean;
  source: string | null;
  label: string | null;
  reason: string | null;
  thin: boolean | null;
  liquidityUsd: number | null;
}

export interface Portfolio {
  address: string;
  family: 'evm' | 'solana';
  totalUsd: number;
  unpricedTokens: number;
  chains: Array<Record<string, unknown>>;
  chainsNotRead: unknown[];
  fills: Array<Record<string, unknown>>;
  fillsAvailable: boolean;
  notes: string[];
}

/** Automatic checks of one token. A clean result means "no red flags found", never more than that. */
export interface TokenChecks {
  chainId: number | 'solana';
  chainName: string;
  token: string;
  symbol: string | null;
  summary: { passed: number; found: number; notChecked: number; text: string };
  checks: Array<Record<string, unknown>>;
  price: Record<string, unknown>;
  facts: Record<string, unknown>;
  wording: string;
  url: string;
}

export interface PriceAlertInput {
  chainId: number | 'solana';
  token: string;
  type: 'above' | 'below' | 'move';
  usd?: number;
  pct?: number;
  windowMin?: 15 | 60 | 240 | 1440;
  direction?: 'up' | 'down' | 'either';
  repeat?: boolean;
  note?: string;
}

export interface PriceAlert {
  id: string;
  chainId: number | 'solana';
  token: string;
  symbol: string | null;
  condition: Record<string, unknown>;
  text: string;
  note: string | null;
  repeat: boolean;
  state: 'active' | 'paused' | 'done';
  lastCheck: Record<string, unknown> | null;
  fired: number;
  lastFiredAt: string | null;
  createdAt: string;
}

/** GET /v1/chains/solana/venues/deep/markets: DEEP pools and open curves, read live. */
export interface DeepMarkets {
  chainId: 'solana';
  /** One row per token: an open curve (progress, quote raised, quote at completion), else its DeepSwap pools added up. */
  markets: Record<string, unknown>[];
  /** Tokens with no tokens sold yet. */
  noTradesYet: Record<string, unknown>[];
  /** SOL in USD used for the USD figures; null when it could not be read. */
  solUsd: number | null;
  solUsdSource: string | null;
  readAt: string;
  notes: string[];
}

/** GET /v1/docs/search: passages of the RouterHouse docs, best match first. */
export interface DocsSearch {
  query: string;
  results: Array<{ title: string; section: string; url: string; markdown: string | null; snippet: string; score: number }>;
  index: Record<string, unknown>;
  method: string;
}
