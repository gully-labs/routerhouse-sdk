import { RouterHouseError } from './errors.js';
import type { Chain, Order, OrderParams, Quote, QuoteParams, RateLimitInfo, TxStatus, VenueList, Hex, Transaction, Address } from './types.js';

export const DEFAULT_BASE_URL = 'https://api.routerhouse.xyz';

export interface RouterHouseOptions {
  /** A Gully RPC key (https://app.gullyrpc.xyz/dashboard/keys). Optional: without one a small per-IP limit applies. */
  apiKey?: string;
  baseUrl?: string;
  /** Per-request timeout, ms (default 20000). */
  timeoutMs?: number;
  fetch?: typeof fetch;
}

function query(p: QuoteParams & Partial<OrderParams>): string {
  const q = new URLSearchParams();
  q.set('chainId', String(p.chainId));
  q.set('inputToken', p.inputToken);
  q.set('outputToken', p.outputToken);
  q.set('amount', typeof p.amount === 'bigint' ? p.amount.toString() : String(p.amount));
  if (p.slippageBps !== undefined) q.set('slippageBps', String(p.slippageBps));
  if (p.venues?.length) q.set('venues', p.venues.join(','));
  if (p.excludeVenues?.length) q.set('excludeVenues', p.excludeVenues.join(','));
  if (p.platformFeeBps !== undefined) q.set('platformFeeBps', String(p.platformFeeBps));
  if (p.feeRecipient) q.set('feeRecipient', p.feeRecipient);
  if (p.taker) q.set('taker', p.taker);
  if (p.recipient) q.set('recipient', p.recipient);
  return q.toString();
}

/** The RouterHouse Order API client. Works in browsers, Node 18+, Bun, Deno and React Native (any global fetch). */
export class RouterHouse {
  readonly baseUrl: string;
  /** Limits read from the last answer. */
  lastRateLimit: RateLimitInfo = { limit: null, remaining: null, tier: null };
  private readonly apiKey?: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(opts: RouterHouseOptions = {}) {
    this.baseUrl = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.apiKey = opts.apiKey;
    this.timeoutMs = opts.timeoutMs ?? 20000;
    const f = opts.fetch ?? (globalThis as { fetch?: typeof fetch }).fetch;
    if (!f) throw new Error('RouterHouse: no fetch available; pass options.fetch');
    this.fetchFn = f.bind(globalThis);
  }

  /** Chains served, with venue counts, the router fee and the fill router (not audited). */
  async chains(signal?: AbortSignal): Promise<Chain[]> {
    return (await this.get<{ chains: Chain[] }>('/v1/chains', signal)).chains;
  }

  /** Venues on one chain and how each is reached. */
  venues(chainId: number, signal?: AbortSignal): Promise<VenueList> {
    return this.get(`/v1/chains/${encodeURIComponent(String(chainId))}/venues`, signal);
  }

  /** An exact-input quote with the venue comparison. No transaction. */
  quote(params: QuoteParams, signal?: AbortSignal): Promise<Quote> {
    return this.get(`/v1/quote?${query(params)}`, signal);
  }

  /**
   * A quote plus the ready-to-sign transaction for `taker` (simulated from it). When the taker must approve first,
   * `approvals` holds the approval transactions and `transaction` is null: send them, then call order() again.
   * RouterHouse never signs anything.
   */
  order(params: OrderParams, signal?: AbortSignal): Promise<Order> {
    return this.get(`/v1/order?${query(params)}`, signal);
  }

  /** Status of a sent transaction. */
  status(tx: Hex, chainId: number, signal?: AbortSignal): Promise<TxStatus> {
    return this.get(`/v1/status/${encodeURIComponent(tx)}?chainId=${encodeURIComponent(String(chainId))}`, signal);
  }

  /** Polls status() until the transaction is mined (success or reverted) or the timeout passes. */
  async waitForStatus(tx: Hex, chainId: number, { intervalMs = 2000, timeoutMs = 120000 } = {}): Promise<TxStatus> {
    const end = Date.now() + timeoutMs;
    for (;;) {
      const s = await this.status(tx, chainId).catch((e) => { if (e instanceof RouterHouseError && e.retryable) return null; throw e; });
      if (s && (s.status === 'success' || s.status === 'reverted')) return s;
      if (Date.now() > end) throw new RouterHouseError('The transaction was not mined in time', 'TIMEOUT', 0, { tx });
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }

  private async get<T>(path: string, signal?: AbortSignal): Promise<T> {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), this.timeoutMs);
    const onAbort = () => ac.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    let res: Response;
    try {
      res = await this.fetchFn(this.baseUrl + path, { headers: { accept: 'application/json', ...(this.apiKey ? { 'x-api-key': this.apiKey } : {}) }, signal: ac.signal });
    } catch (e) {
      if (signal?.aborted) throw e;
      throw new RouterHouseError(ac.signal.aborted ? 'RouterHouse did not answer in time' : 'Could not reach RouterHouse', ac.signal.aborted ? 'TIMEOUT' : 'NETWORK', 0);
    } finally {
      clearTimeout(t);
      signal?.removeEventListener('abort', onAbort);
    }
    const num = (h: string) => { const v = res.headers.get(h); return v === null ? null : Number(v); };
    this.lastRateLimit = { limit: num('x-ratelimit-limit'), remaining: num('x-ratelimit-remaining'), tier: res.headers.get('x-ratelimit-tier') };
    let body: unknown = null;
    try { body = await res.json(); } catch { /* not json */ }
    if (res.ok) return body as T;
    const err = (body as { error?: { code?: string; message?: string; details?: Record<string, unknown> } } | null)?.error;
    const ra = res.headers.get('retry-after');
    throw new RouterHouseError(err?.message ?? `HTTP ${res.status}`, err?.code ?? (res.status === 429 ? 'RATE_LIMITED' : 'INTERNAL'), res.status, err?.details, ra ? Number(ra) : undefined);
  }
}

/** The smallest wallet RouterHouse needs: viem's WalletClient fits, so does a thin EIP-1193 adapter (see eip1193Sender). */
export interface TransactionSender {
  sendTransaction(tx: { to: Address; data: Hex; value: bigint; chainId: number; account: Address }): Promise<Hex>;
}

/** Wrap any EIP-1193 provider (window.ethereum, the Gully Wallet, WalletConnect) as a TransactionSender. */
export function eip1193Sender(provider: { request(a: { method: string; params?: unknown[] }): Promise<unknown> }): TransactionSender {
  return {
    async sendTransaction(tx) {
      const current = Number(await provider.request({ method: 'eth_chainId' }));
      if (current !== tx.chainId) await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x' + tx.chainId.toString(16) }] });
      return (await provider.request({ method: 'eth_sendTransaction', params: [{ from: tx.account, to: tx.to, data: tx.data, value: '0x' + tx.value.toString(16) }] })) as Hex;
    },
  };
}

export interface ExecuteHooks {
  /** Called before each wallet prompt. */
  onStep?(step: { kind: 'approval' | 'swap'; index: number; transaction: Transaction }): void;
  /** Called after each transaction is sent. */
  onSent?(step: { kind: 'approval' | 'swap'; hash: Hex }): void;
}

/**
 * Runs an order end to end in the user's own wallet: asks for the order, sends any approval transactions (and waits
 * for them), asks again, then sends the swap. The wallet signs every step; RouterHouse never holds a key.
 */
export async function executeOrder(client: RouterHouse, sender: TransactionSender, params: OrderParams, hooks: ExecuteHooks = {}): Promise<{ order: Order; hash: Hex }> {
  let order = await client.order(params);
  if (order.approvals.length) {
    let i = 0;
    for (const a of order.approvals) {
      hooks.onStep?.({ kind: 'approval', index: i++, transaction: a.transaction });
      const hash = await sender.sendTransaction({ to: a.transaction.to, data: a.transaction.data, value: BigInt(a.transaction.value || '0'), chainId: params.chainId as number, account: params.taker });
      hooks.onSent?.({ kind: 'approval', hash });
      const s = await client.waitForStatus(hash, params.chainId as number);
      if (s.status !== 'success') throw new RouterHouseError('The approval transaction failed', 'SIMULATION_FAILED', 0, { hash });
    }
    order = await client.order(params);
  }
  if (!order.transaction) throw new RouterHouseError(order.next || 'No transaction was built', 'NO_ROUTE', 0);
  const tx = order.transaction;
  hooks.onStep?.({ kind: 'swap', index: 0, transaction: tx });
  const hash = await sender.sendTransaction({ to: tx.to, data: tx.data, value: BigInt(tx.value || '0'), chainId: tx.chainId, account: params.taker });
  hooks.onSent?.({ kind: 'swap', hash });
  return { order, hash };
}
