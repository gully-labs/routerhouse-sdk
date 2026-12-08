# Webhooks (DESIGN ONLY, not built, not live)

Status: design. Single-chain swaps settle in one transaction the integrator already watches (`/v1/status/{tx}`), so
webhooks start only with **cross-chain orders** (owner scope 2026-12-08: our own Hyperlane stack + the Gully Solver
model), where an order has a life longer than one transaction.

## Events
| event | when | key fields |
|---|---|---|
| `order.filled` | the solver paid the output on the destination chain and the source leg settled | `orderId`, `srcChainId`, `srcTx`, `dstChainId`, `dstTx`, `inAmount`, `outAmount`, `filledAt` |
| `order.failed` | the order can no longer be filled (expired, refused by limits, source leg reverted) | `orderId`, `reason` (`expired`, `limit`, `reverted`), `srcTx` |
| `order.refunded` | the user's input went back to them on the source chain | `orderId`, `refundTx`, `refundAmount` |

## Delivery
- Registered per Gully RPC key in the developer console (shared with the Gully RPC portal): one HTTPS URL, the events
  wanted, a secret shown once.
- `POST` JSON `{ id, type, createdAt, data }`, header `RouterHouse-Signature: t=<unix>,v1=<hex HMAC-SHA256(secret, t + "." + body)>`;
  receivers reject a timestamp older than 5 minutes. `id` is the idempotency key.
- Retries on non-2xx or timeout (10 s): 8 attempts with backoff (30 s .. 6 h), then the delivery is marked failed and
  shown in the console with a "send again" button; a test event button.
- Nothing secret in a payload; addresses and hashes are public on chain anyway.

## Not before
- Cross-chain orders exist (fork rehearsal only today: gully-ops PR #1095).
- The developer console exists (Gully RPC portal, phase 3 of the plan).
