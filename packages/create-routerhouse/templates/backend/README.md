# Node backend: quote, order, coin facts, webhooks

```sh
ROUTERHOUSE_API_KEY=<optional> node server.mjs            # http://localhost:8787
curl 'http://localhost:8787/quote?sell=0x0000000000000000000000000000000000000000&buy=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&amount=1000000000000000'
curl 'http://localhost:8787/quote?chainId=solana&sell=So11111111111111111111111111111111111111112&buy=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=10000000'
curl 'http://localhost:8787/order?sell=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&buy=0x0000000000000000000000000000000000000000&amount=1000000&taker=<user wallet>'
curl 'http://localhost:8787/token?chainId=8453&address=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
curl 'http://localhost:8787/stocks?chainId=4663'
ROUTERHOUSE_API_KEY=... node setup-webhook.mjs https://your-server.example/webhooks/routerhouse

node chains.mjs all                     # one quote per chain: Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Solana
node chains.mjs base 0xYourWallet       # also the unsigned order for that wallet
```

- `/quote` answers the amounts, the route, every route compared **after its network fee** (sorted on `netOutAmount`,
  the figure the router ranks on), the fair-price verdict, the checks and a share link. On Solana: the route legs.
- `/order` answers the approval transactions (when needed) and the swap transaction for your user's wallet to sign
  (Solana: one base64 transaction), plus `orderId` when your key has a webhook. RouterHouse and this server never sign.
- A refusal keeps the API's own `code`. `429 RATE_LIMITED` and `503 BUSY` are retried after `Retry-After`; when they
  still fail the caller gets the same status with `Retry-After`.
- `/stocks` passes on `tradable` as the API answers it for the chain right now.
- `/webhooks/routerhouse` checks `RouterHouse-Signature` (HMAC-SHA256 over `"<t>.<raw body>"`, 5-minute window) and
  skips event ids it already handled. Answer within 10 s; failed deliveries are retried 7 more times over about 11 hours.
- No dependencies (Node 18+). `routerhouse.mjs` = the few calls this needs; `@routerhouse/sdk` has them too.
