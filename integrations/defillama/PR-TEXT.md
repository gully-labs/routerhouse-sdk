# PR text for DefiLlama/dimension-adapters (fill the <...> parts on the day it is opened)

Title: `feat: add RouterHouse aggregator volume`

Body (enable "Allow edits by maintainers"):

```
Adds `aggregators/routerhouse/index.ts`: DEX aggregator volume for RouterHouse.

##### Name (to be shown on DefiLlama):
RouterHouse

##### Twitter Link:
<RouterHouse X account>

##### List of audit links if any:
None.

##### Website Link:
https://routerhouse.xyz (docs: https://docs.routerhouse.xyz, API: https://api.routerhouse.xyz/openapi.json)

##### Logo (High resolution, will be shown with rounded borders):
<link to the RouterHouse kit mark, 1024 px PNG>

##### Current TVL:
None (aggregator, holds no funds between transactions).

##### Chain:
<the chains left in chainConfig: Base, BSC, Robinhood, Elysium>

##### Coingecko ID / Coinmarketcap ID:
None.

##### Short Description (to be shown on DefiLlama):
RouterHouse is a swap router API: one quote compares the venues on a chain and the swap fills at the route that pays the most after network fee.

##### Token address and ticker if any:
None.

##### Category:
DEX Aggregator

##### Oracle Provider(s):
None.

##### forkedFrom:
None.

##### methodology:
Volume = input amount (venue part plus router fee) of every `Filled` event of GullyCoreFillRouter
(0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6, same address on every listed chain, source verified on Sourcify).
Swaps that fill directly in Gully Core pools do not pass through this router and are not counted (Gully Core counts them
as DEX volume), so nothing is counted twice inside this adapter.

##### Github org/user:
<RouterHouse GitHub org>

##### Does this project have a referral program?
No.

Reviewer questions, answered up front:
- 0-volume days: <true/false>; RouterHouse is new (fill router deployed 2026-11-08 on BNB and Robinhood; first routed
  fill 2026-12-09), and a day with no routed swap is a real 0.
- Numbers vs our dashboard: https://app.routerhouse.xyz/api/listing/v1/volume reads the same events, priced in USD.
- Fee rate: router fee 15 bps on outside-venue fills, unchanged since deploy; this PR reports volume only.
- Related listings: Gully Core (DEX). No open PR.
- Test output (`pnpm test aggregators routerhouse <date>`) for three days with fills:
<paste>

Server-side follow-up after merge: `dimensions: { aggregators: "routerhouse" }`.
```
