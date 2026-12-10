# Webhooks (LIVE since 2026-12-09)

Single-chain orders today: `order.filled`, `order.failed`, `order.expired` per API key. The full guide is
https://docs.routerhouse.xyz/webhooks/ ; the API is in https://api.routerhouse.xyz/openapi.json (tag `webhooks`).

- Manage from your server with your key (`POST/GET /v1/webhooks`, `.../{id}/test`, `.../{id}/rotate-secret`,
  `.../deliveries`, `.../deliveries/{id}/resend`; requests with an `Origin` header are refused) or in the dashboard
  (https://app.routerhouse.xyz/dashboard/#webhooks). Public https URLs only, at most 5 per key, secret shown once.
- `/v1/order` answers `orderId` when your key has an endpoint. Pass it to `/v1/status/{tx}?orderId=` after sending, or
  read `/v1/orders/{orderId}`. A reverted swap emits no logs, so `order.failed` comes when you name the transaction.
- Delivery: `POST {id, type, createdAt, data}` with `RouterHouse-Signature: t=<unix>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>`;
  refuse t older than 5 minutes; `id` is the idempotency key. 2xx within 10 s; 8 attempts (30 s, 2 m, 10 m, 30 m, 1 h,
  3 h, 6 h) then failed; no redirects followed.
- Checks for every language in `examples/` (node-backend, nextjs-swap, python, go), all tested against
  `examples/fixtures/webhook.json`.

Later: `order.refunded` with cross-chain orders (fork rehearsal only today).
