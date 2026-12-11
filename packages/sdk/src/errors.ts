/** Every non-2xx answer becomes a RouterHouseError with the API's own code. */
export type RouterHouseErrorCode =
  | 'BAD_REQUEST' | 'INVALID_KEY' | 'UNSUPPORTED_CHAIN' | 'NOT_FOUND' | 'NO_ROUTE' | 'RATE_LIMITED' | 'BUSY'
  | 'NOT_SUPPORTED_YET' | 'VENUE_FILTER_NOT_BUILDABLE' | 'INSUFFICIENT_BALANCE' | 'SIMULATION_FAILED' | 'STATE_UNREADABLE'
  | 'UPSTREAM_UNAVAILABLE' | 'KEYCHECK_DOWN' | 'RPC_UNAVAILABLE' | 'METHOD_NOT_ALLOWED' | 'FAIR_PRICE_REFUSED' | 'STOCK_TRADING_CLOSED' | 'NO_STOCKS' | 'ORIGIN_NOT_ALLOWED'
  | 'STOCK_EXCLUDED' | 'MARKET_CLOSED' | 'STOCK_CHECK_UNAVAILABLE' | 'VENUE_NOT_AVAILABLE' | 'PRICE_IMPACT_TOO_HIGH' | 'PAYMENT' | 'NO_PRICE' | 'TOKEN_NOT_FOUND'
  | 'TOO_MANY_ALERTS' | 'TOO_MANY_FOLLOWS' | 'TOO_MANY_WALLETS' | 'ALERTS_OFF' | 'FOLLOWS_OFF' | 'UPSTREAM_ERROR'
  | 'APPROVAL_REQUIRED' | 'SLIPPAGE_TOO_HIGH' | 'KEY_REQUIRED' | 'SERVER_ONLY' | 'TOO_MANY_ENDPOINTS' | 'DUPLICATE_ENDPOINT' | 'NETWORK' | 'TIMEOUT' | 'INTERNAL'
  | 'XCHAIN_NOT_DEPLOYED' | 'XCHAIN_PRICE_STALE' | 'XCHAIN_PRICE_UNAVAILABLE' | 'XCHAIN_FEE_UNKNOWN' | 'XCHAIN_OVER_LIMIT' | 'XCHAIN_HYPE_ONLY' | 'XCHAIN_ASSET_NOT_ACCEPTED' | 'XCHAIN_AMOUNT_TOO_SMALL' | 'XCHAIN_LEG_REFUSED'
  // raised by this SDK before anything is signed
  | 'NOT_OPEN_YET' | 'UNSAFE_APPROVAL' | 'UNSAFE_ORDER' | 'PRICE_MOVED' | 'APPROVAL_PENDING' | (string & {});

export class RouterHouseError extends Error {
  readonly name = 'RouterHouseError';
  constructor(
    message: string,
    readonly code: RouterHouseErrorCode,
    readonly status: number,
    readonly details?: Record<string, unknown>,
    /** Seconds to wait before retrying, when the API said so (429 / 503). */
    readonly retryAfter?: number,
  ) {
    super(message);
  }
  /** True for answers worth retrying later (rate limit, busy, upstream down, network). */
  get retryable(): boolean {
    return this.status === 429 || this.status === 503 || this.code === 'NETWORK' || this.code === 'TIMEOUT';
  }
}

export function isRouterHouseError(e: unknown): e is RouterHouseError {
  return e instanceof RouterHouseError || (typeof e === 'object' && e !== null && (e as { name?: string }).name === 'RouterHouseError');
}

/**
 * Built but NOT OPEN YET on RouterHouse. These features ship in the SDK so their types are ready, and every call to
 * them against the live API ends in a RouterHouseError with code 'NOT_OPEN_YET' (never a silent failure). Nothing
 * here works today; check `chains()` / the docs before relying on any of them.
 */
export const NOT_OPEN_YET = {
  signedOrders: 'Signed limit orders and DCA are not open yet on RouterHouse (the order book is not live).',
  crossChain: 'Cross-chain orders are not open yet on RouterHouse.',
  evmIntegratorFee: 'Integrator fees on EVM chains are not open yet: they need RouterHouse FillRouter v2, which is not live. Solana integrator fees (platformFeeBps + feeAccount) work today.',
  closeInputAccount: 'Solana closeInputAccount (sell all and reclaim the deposit) is not open yet: the API built the order without closing the account. Leave closeInputAccount out to get the order.',
  stealth: 'Stealth receive addresses are experimental and switched off.',
} as const;
export type NotOpenYetFeature = keyof typeof NOT_OPEN_YET;

/** The clear error for a feature that is not open yet. `cause` = the API's own answer, when there was one. */
export function notOpenYet(feature: NotOpenYetFeature, cause?: RouterHouseError): RouterHouseError {
  const api = cause ? ` The API answered: ${cause.code} (${cause.message})` : '';
  return new RouterHouseError(`${NOT_OPEN_YET[feature]}${api}`, 'NOT_OPEN_YET', cause?.status ?? 0, { feature, notOpenYet: true, apiCode: cause?.code });
}

/** Answers that mean "the API does not serve this yet". Anything else (bad key, rate limit, ...) passes through. */
export function rethrowNotOpenYet(feature: NotOpenYetFeature, e: unknown): never {
  if (isRouterHouseError(e) && (e.status === 404 || ['NOT_FOUND', 'NOT_OPEN', 'NOT_OPEN_YET', 'NOT_SUPPORTED_YET', 'XCHAIN_NOT_DEPLOYED', 'ORDERS_NOT_OPEN'].includes(e.code))) throw notOpenYet(feature, e);
  throw e;
}
