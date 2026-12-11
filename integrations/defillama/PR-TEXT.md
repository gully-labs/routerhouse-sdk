# PR to DefiLlama/dimension-adapters (from routerhouse/dimension-adapters)

Branch: `routerhouse` with one file `aggregators/routerhouse/index.ts` (= `adapter/index.ts`). Turn on "Allow edits by
maintainers". Do not touch `pnpm-lock.yaml`, add no dependency.

Title: `feat: add RouterHouse aggregator volume and fees`

Body (fill the three `<...>` lines on the day):

```
Adds `aggregators/routerhouse/index.ts`: DEX aggregator volume, fees and revenue for RouterHouse.

##### Name (to be shown on DefiLlama):
RouterHouse

##### Twitter Link:
https://x.com/RouterHouse

##### List of audit links if any:
None.

##### Website Link:
https://routerhouse.xyz

##### Logo (High resolution, will be shown with rounded borders):
https://routerhouse.xyz/kit/mark/mark-roofline-on-dark.svg (1024 px PNG attached to this PR)

##### Current TVL:
None. RouterHouse holds no user funds between transactions.

##### Treasury Addresses (if the protocol has treasury):
RouterHouse Safe (router fee recipient, fixed in the contract): 0x779E12e4140FC07888Dc5A460f6a59b09AE2eed9 on
Robinhood, Base, BNB Chain, Arbitrum and Ethereum; 0x6d12777f61567F9B828F114A88556A19Eb312a4A on Kinetiq Elysium.

##### Chain:
<chains with real fills: Robinhood, Elysium, Base, BSC, Arbitrum, Ethereum>

##### Coingecko ID / Coinmarketcap ID:
None.

##### Short Description (to be shown on DefiLlama):
RouterHouse is a swap router and API for apps: each quote compares the venues it routes on a chain and fills the swap at the route that returns the most after network fee.

##### Token address and ticker if any:
None.

##### Category:
DEX Aggregator

##### Oracle Provider(s):
None.

##### forkedFrom:
None.

##### methodology:
Volume = amountIn minus refund of every `Filled` event of the RouterHouse fill router
0xCAdD4bCB372a721f71244908c0a1DB9F490C5263 (same address on every listed chain, deployed 2026-12-11, source verified
on Sourcify), counted on the input token. Fees = the RouterHouse router fee (`feeAmount` in `Filled`: 15 bps on outside
venues, 0 on Gully Core pools, capped at 50 bps in the contract, a raise waits 7 days on chain) plus the optional fee an
integrating app adds (`IntegratorFeeCharged`, max 1 %). Revenue = the router fee, paid to the RouterHouse Safe.
SupplySideRevenue = integrator fees, paid or credited to the apps.

##### Github org/user:
https://github.com/routerhouse

##### Does this project have a referral program?
Yes: integrating apps can add their own fee (counted as SupplySideRevenue). A referral share of the router fee is
planned through a weekly claim contract; it pays nothing yet, so nothing is subtracted today.

Docs: https://docs.routerhouse.xyz · API: https://api.routerhouse.xyz/openapi.json · Status: https://status.routerhouse.xyz
Telegram: https://t.me/Router_House

Reviewer questions, answered up front:
- 0-volume days: yes, they can be real. RouterHouse's own router went live on 2026-12-11; <N> fills on <D> days
  since then (count per chain below). Before 2026-12-11 RouterHouse routed through the Gully Core fill router
  (0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6), which other Gully apps also use; those fills cannot be attributed to
  RouterHouse on chain, so they are not counted and `start` is the v2 deploy day.
- Numbers vs our dashboard: https://app.routerhouse.xyz/api/listing/v1/volume reads the same events, priced in USD.
- Fee rate/split changes: none since deploy (15 bps, integrator fee set per swap by the app).
- Double counting: aggregator volume only; the venues' own DEX volume stays in their own listings.
- Related listings: none (no Gully Core listing on DefiLlama). No open PR.
- Test output (`npm test aggregators routerhouse <date>`) for three days with fills:
<paste>
```
