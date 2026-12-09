# Node backend: quote, order, webhooks

```sh
ROUTERHOUSE_API_KEY=<optional> node server.mjs            # http://localhost:8787
curl 'http://localhost:8787/quote?sell=0x0000000000000000000000000000000000000000&buy=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&amount=1000000000000000'
curl 'http://localhost:8787/order?sell=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&buy=0x0000000000000000000000000000000000000000&amount=1000000&taker=<user wallet>'
ROUTERHOUSE_API_KEY=... node setup-webhook.mjs https://your-server.example/webhooks/routerhouse
```

- `/order` answers the approval transactions (when needed) and the swap transaction for your user's wallet to sign,
  plus `orderId` when your key has a webhook. RouterHouse and this server never sign.
- `/webhooks/routerhouse` checks `RouterHouse-Signature` (HMAC-SHA256 over `"<t>.<raw body>"`, 5-minute window) and
  skips event ids it already handled. Answer within 10 s; failed deliveries are retried 7 more times over about 11 hours.
- No dependencies (Node 18+). `routerhouse.mjs` = the few calls this needs; `@routerhouse/sdk` has them too.
