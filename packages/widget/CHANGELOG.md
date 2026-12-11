# Changelog: @routerhouse/widget

## Unreleased

- `@routerhouse/widget/kit`: `<routerhouse-token-picker>`, `<routerhouse-chain-picker>`, `<routerhouse-route>`, `<routerhouse-order-status>`, `<routerhouse-fee>` + React wrappers (`/kit/react`) and the script `routerhouse-kit.js`.
- `@routerhouse/widget/token-icons`: the one logo lookup every Kit part uses (`configureIcons`, glyph fallback).
- `@routerhouse/widget/theme`: presets, `checkTheme` (WCAG AA), `themeStyle`, `snippet` (HTML + React).

## 0.1.1

- The chain and token pickers are buttons that open a list over the card (with a search box for long lists), not native `<select>` elements: the same look in every browser and 44 px rows on a phone.
- The flip button and the docs link use small line icons; the note says the user's own wallet signs every step.
- The quote lines and the venue list keep their room from the first paint, so the card does not grow when a quote arrives (no layout shift).
- Hosted at `https://routerhouse.xyz/sdk/0.1.1/routerhouse-widget.js` once routerhouse.xyz publishes it; `/sdk/0.1.0/` stays unchanged.

## 0.1.0 (unreleased)

First release. See the package README and https://docs.routerhouse.xyz.

- Talks to the RouterHouse Order API v1 (https://api.routerhouse.xyz/openapi.json).
- The chain list comes from the API at runtime (`GET /v1/chains`); a built-in list is used only when the API cannot be reached.
- Never signs: every transaction goes to the user's own wallet.
- Shows the fair-price verdict and safety checks of every quote; nothing is signed for a route marked not tradable.
- Integrator fees are not supported yet (the API answers NOT_SUPPORTED_YET).
