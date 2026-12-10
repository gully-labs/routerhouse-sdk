// DefiLlama dimension-adapters: aggregators/routerhouse/index.ts  (prepared, not submitted)
// Volume = the input side of every GullyCoreFillRouter.Filled event on the chains RouterHouse serves.
import { FetchOptions, FetchResultV2, SimpleAdapter } from "../../adapters/types";
import { CHAIN } from "../../helpers/chains";

/** `feeAmount` is in `currencyIn`; address(0) is the native coin. */
const FILLED_EVENT =
  "event Filled(address indexed payer, address indexed target, address indexed recipient, address currencyIn, address currencyOut, uint256 amountIn, uint256 spent, uint256 feeAmount, uint256 amountOut, uint256 refund)";

/** chain -> fill router (GET https://api.routerhouse.xyz/v1/chains, fillRouter.address) and its start day (confirm each router's deploy day before submitting) */
export const ROUTERS: Record<string, { chainId: number; router: string; start: string }> = {
  [CHAIN.BASE]: { chainId: 8453, router: "0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6", start: "2026-12-02" },
  [CHAIN.BSC]: { chainId: 56, router: "0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6", start: "2026-12-02" },
  // Robinhood Chain 4663: add `[CHAIN.<name>]` once DefiLlama's SDK lists the chain (same router address).
};

const fetch = async (options: FetchOptions): Promise<FetchResultV2> => {
  const { router } = ROUTERS[options.chain];
  const dailyVolume = options.createBalances();
  const logs = await options.getLogs({ target: router, eventAbi: FILLED_EVENT });
  for (const log of logs) {
    // `spent` is what the venue took of `amountIn` after the router fee; spent + feeAmount is what the user paid.
    // The router fee (feeAmount) is reported by the Gully Core adapter (dexs/gullycore) already: volume only here.
    dailyVolume.add(log.currencyIn, BigInt(log.spent) + BigInt(log.feeAmount));
  }
  return { dailyVolume };
};

const adapter: SimpleAdapter = {
  version: 2,
  adapter: Object.fromEntries(Object.entries(ROUTERS).map(([chain, r]) => [chain, { fetch, start: r.start }])),
  methodology: {
    Volume: "Input amount of every swap that RouterHouse routed through its fill router (Filled events). Swaps that fill in Gully Core pools are not included.",
  },
};
export default adapter;
