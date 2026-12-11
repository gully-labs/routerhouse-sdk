# Changelog: create-routerhouse

## 0.1.0 (unreleased)

First release. See the package README and https://docs.routerhouse.xyz.

- Templates: node, web, backend (quote, order, webhooks), nextjs, vite (hosted builds, hash-checked), bot (price watch), telegram, discord, python, go. New projects install only
  published packages (`PUBLISHED` in bin/create.mjs; the widget file is copied from app.routerhouse.xyz until it is on npm).

- Talks to the RouterHouse Order API v1 (https://api.routerhouse.xyz/openapi.json).
- The chain list comes from the API at runtime (`GET /v1/chains`); a built-in list is used only when the API cannot be reached.
- Never signs: every transaction goes to the user's own wallet.
- Shows the fair-price verdict and safety checks of every quote; nothing is signed for a route marked not tradable.
- Integrator fees are not supported yet (the API answers NOT_SUPPORTED_YET).
