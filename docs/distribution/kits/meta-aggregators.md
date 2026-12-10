# Kit: meta-aggregators and price comparers

List RouterHouse as one of the routers you compare.

## Adapter contract

| You need | RouterHouse |
|---|---|
| Supported chains | `GET /v1/chains` (`status: "live"`) |
| Quote | `GET /v1/quote?chainId&inputToken&outputToken&amount[&slippageBps]` |
| Amount the user gets | `outAmount` (after the router fee; no surplus is kept) and `minOutAmount` |
| Gas | `gas.estimate` (units), `gas.costNative` |
| Transaction | `GET /v1/order?…&taker=<user>` gives `transaction { to, data, value }` or `approvals[]` first |
| Spender to approve | each `approvals[].spender` in the order answer; do not assume one address per chain |
| Native coin | `0x0000000000000000000000000000000000000000` (the `0xEeee…EEeE` form is accepted) |
| Quote life | `expiresAt` |
| Errors | `{ error: { code } }`: `NO_ROUTE`, `FAIR_PRICE_REFUSED`, `SLIPPAGE_TOO_HIGH`, `BUSY`, `RATE_LIMITED` |

## Sample adapter (TypeScript, fetch only)

```ts
const API = 'https://api.routerhouse.xyz';
export const name = 'RouterHouse';
export async function chains(): Promise<number[]> {
  const { chains } = await (await fetch(`${API}/v1/chains`)).json();
  return chains.filter((c: any) => c.status === 'live' && c.family === 'evm').map((c: any) => c.chainId);
}
export async function getQuote(chainId: number, from: string, to: string, amount: string, user?: string, slippagePct = 0.5) {
  const p = new URLSearchParams({ chainId: String(chainId), inputToken: from, outputToken: to, amount, slippageBps: String(Math.round(slippagePct * 100)) });
  const path = user ? 'order' : 'quote';
  if (user) p.set('taker', user);
  const r = await fetch(`${API}/v1/${path}?${p}`, { headers: process.env.ROUTERHOUSE_API_KEY ? { 'x-api-key': process.env.ROUTERHOUSE_API_KEY } : {} });
  const q = await r.json();
  if (!r.ok) throw new Error(q?.error?.code ?? `HTTP ${r.status}`);
  return {
    amountReturned: q.outAmount,
    minAmountReturned: q.minOutAmount,
    estimatedGas: q.gas?.estimate,
    tokenApprovalAddress: q.approvals?.[0]?.spender ?? null,
    rawQuote: q.transaction ? { to: q.transaction.to, data: q.transaction.data, value: q.transaction.value } : null,
  };
}
```

## Notes for a fair comparison

- Compare `outAmount` (net of fees) and include gas the way you do for other routers.
- Ask with the user's address when you have it: the order is then simulated from that address.
- Keyless calls are limited per address. For a comparer, ask for a key (plans on the dashboard) and keep it server side.
- Latency and uptime are on <https://status.routerhouse.xyz>; `/healthz` reports capacity.
