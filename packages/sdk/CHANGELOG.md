# Changelog: @routerhouse/sdk

## 0.1.0 (unreleased)

First release. See the package README and https://docs.routerhouse.xyz.

- Talks to the RouterHouse Order API v1 (https://api.routerhouse.xyz/openapi.json).
- The chain list comes from the API at runtime (`GET /v1/chains`); a built-in list is used only when the API cannot be reached.
- Stocks: `stocks()` and `stockQuote()` (quotes only).
- Never signs: every transaction goes to the user's own wallet.
- Cross-chain orders (`rh.xchain`, `executeXchainOrder`, `waitForXchain`, `checkXchainOrder`): opens when RouterHouse switches cross-chain on; until then the API answers 404.
- Shows the fair-price verdict and safety checks of every quote; nothing is signed for a route marked not tradable.
- `executeOrder`: approvals are for the exact input amount, a Permit2 allowance ends within 1 hour, and the swap and every
  approval must be for the contract the route names; anything else is refused before the wallet is asked.
- Integrator fees are not supported yet (the API answers NOT_SUPPORTED_YET).
