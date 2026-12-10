# DefiLlama aggregator adapter (prepared, NOT submitted)

`routerhouse.ts` is a volume adapter for DefiLlama's `dimension-adapters` repo (file `aggregators/routerhouse/index.ts`).
It counts the `Filled` events of the fill router RouterHouse routes through: the input side of each fill is the volume.

- Routes that fill in a Gully Core pool do not pass through the fill router and are not counted.
- Solana routes are not counted (no on-chain router event).
- Router addresses come from `GET https://api.routerhouse.xyz/v1/chains` (`fillRouter.address`); `LIVE=1 node --test
  routerhouse.test.mjs` fails when the adapter and the live API disagree.
- Start dates: BNB and Robinhood from their Sourcify deploy blocks; Base and Kinetiq Elysium have no indexed deploy
  transaction, so `start` is left out (DefiLlama: "If the start cannot be determined, omit it rather than guess").
- Written to DefiLlama's current rules (read 2026-12-10, `AGENTS.md` and `aggregators/AGENTS.md` in
  https://github.com/DefiLlama/dimension-adapters): `version: 2`, `pullHourly: true`, one `chainConfig`, named
  `eventAbi` with a `target` (no `noTarget`), breakdown label + `breakdownMethodology`, no new dependencies.

## Why it is not submitted yet (2026-12-10)

DefiLlama's rules, read 2026-12-10:

- `AGENTS.md` (dimension-adapters): "A single pool or hook is not a protocol. List only chains with real activity;
  hundreds of chains with zero cumulative volume is not a feature."
- `AGENTS.md`: the PR must "pre-answer the questions every review asks: is a 0-volume/0-fee day correct for this
  protocol?" and "Listing prerequisites: website, X/Twitter and docs in the PR body".
- https://docs.llama.fi/list-your-project/submit-a-project: "Every new listing requires a DefiLlama account and a team".

RouterHouse's routed volume through the fill router, all time, on 2026-12-10: one fill, $1.51 (Robinhood Chain,
2026-12-09; `https://app.routerhouse.xyz/api/listing/v1/volume`). That is a zero-volume listing, and RouterHouse has no
X account yet.

## Minimum before opening the PR

1. Real routed fills on each chain the adapter lists, on most days for about two weeks (DefiLlama names no number;
   drop chains with no fills from `chainConfig` before submitting).
2. A RouterHouse X account (link goes in the PR body).
3. A DefiLlama account + team made with a RouterHouse email (owner).
4. Run their test on three past days with fills and paste the output into the PR (`PR-TEXT.md` has the text).

Test (from a fork of `DefiLlama/dimension-adapters`, Node 22, pnpm):

```
pnpm i
mkdir -p aggregators/routerhouse && cp <this folder>/routerhouse.ts aggregators/routerhouse/index.ts
pnpm test aggregators routerhouse 2026-12-10        # the date is the END of the window
```
