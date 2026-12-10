# DefiLlama aggregator adapter (prepared, not submitted)

`routerhouse.ts` is a volume adapter for DefiLlama's `dimension-adapters` repo (folder `aggregators/routerhouse/index.ts`).
It counts the `Filled` events of the fill routers RouterHouse routes through: the input side of each fill is the volume.

- Routes that fill in a Gully Core pool do not pass through a fill router and are not counted here (they are DEX volume
  of Gully Core, counted by the Gully Core adapter).
- Addresses come from `GET https://api.routerhouse.xyz/v1/chains` (`fillRouter.address`); `routerhouse.test.mjs` fails
  when the adapter and the live API disagree.
- Start blocks are the routers' deploy blocks; fill them in before submitting (the test prints what is missing).
- Chains appear in the adapter only where DefiLlama's SDK knows the chain. Kinetiq Elysium and Anubis are left out
  until DefiLlama lists them.

Submit only after the first real routed volume: an adapter that reports zero is usually turned away.
Owner steps: fork `DefiLlama/dimension-adapters`, copy the file, run `npm test aggregators routerhouse`, open the PR.
