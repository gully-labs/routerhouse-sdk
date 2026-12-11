# DefiLlama aggregator adapter (prepared, NOT submitted)

`routerhouse.ts` is the adapter for DefiLlama's `dimension-adapters` repo (file `aggregators/routerhouse/index.ts`).
It reads RouterHouse's own fill router, FillRouter v2 `0xCAdD4bCB372a721f71244908c0a1DB9F490C5263` (same address on
Robinhood, Kinetiq Elysium, Base, BNB Chain, Arbitrum, Ethereum; deployed 2026-12-11, deploy blocks in the comments):

- Volume = `amountIn - refund` of every `Filled` event, on the input token.
- Fees = router fee (`feeAmount`) + integrator fees (`IntegratorFeeCharged`); Revenue = ProtocolRevenue = router fee
  (to the RouterHouse Safe); SupplySideRevenue = integrator fees (to the apps).
- The Gully Core fill router v1 (`0x7577…D9c6`) is not counted: its fills cannot be tied to RouterHouse on chain (the
  Gully Core app and Gully ID wallet build the same call) and its fee goes to the Gully Core Safe.
- Solana routes are not counted (no RouterHouse program on Solana).

`PR-TEXT.md` is the PR body. The listing package (logo, form answers, checklist with live fill counts) is in the
private gully-marketing repo, `listings/defillama-routerhouse/`.

Test: `node --test integrations/defillama/routerhouse.test.mjs` (`LIVE=1` also checks the router code on every chain).
DefiLlama's own runner (2026-12-11, master 622327bd, sdk 5.0.255): all six chains run, no error.

## Not submitted yet (2026-12-11)

DefiLlama (dimension-adapters `AGENTS.md`): "List only chains with real activity"; "Every new listing requires a
DefiLlama account and a team" (docs.llama.fi/list-your-project/submit-a-project). Router v2 had 0 fills on every chain
when read (2026-12-11 ~19:45 UTC). Open the PR after about two weeks of real fills on each listed chain (drop the
others), with the test output for three days with fills pasted into the PR text.
