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
  | 'UNSAFE_APPROVAL' | 'UNSAFE_ORDER' | 'PRICE_MOVED' | 'APPROVAL_PENDING' | (string & {});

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
