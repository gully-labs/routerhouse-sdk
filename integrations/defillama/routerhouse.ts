// DefiLlama dimension-adapters: aggregators/routerhouse/index.ts  (prepared, NOT submitted: see README.md)
// Volume = the input side of every GullyCoreFillRouter `Filled` event on the EVM chains RouterHouse serves.
import { FetchOptions, SimpleAdapter } from "../../adapters/types";
import { CHAIN } from "../../helpers/chains";

// GullyCoreFillRouter (source verified on Sourcify). `currencyIn` = address(0) means the chain's native coin.
// `spent` = what the venue received; `feeAmount` = RouterHouse's router fee, taken in `currencyIn` before the venue call.
const FILLED_EVENT =
  "event Filled(address indexed payer, address indexed target, address indexed recipient, address currencyIn, address currencyOut, uint256 amountIn, uint256 spent, uint256 feeAmount, uint256 amountOut, uint256 refund)";

const LABEL = "Routed swaps";

// Router address per chain: https://api.routerhouse.xyz/v1/chains (fillRouter.address), same CREATE3 address on every chain.
// Start dates: deploy blocks from Sourcify (BNB block 132459830, Robinhood block 109483367, both 2026-11-08 UTC).
// Base and Kinetiq Elysium: the deploy transaction is not indexed by Sourcify, so `start` is left out rather than guessed.
const chainConfig: Record<string, { router: string; start?: string }> = {
  [CHAIN.BASE]: { router: "0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6" },
  [CHAIN.BSC]: { router: "0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6", start: "2026-11-08" },
  [CHAIN.ROBINHOOD]: { router: "0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6", start: "2026-11-08" },
  [CHAIN.ELYSIUM]: { router: "0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6" },
};

const fetch = async (options: FetchOptions) => {
  const { router } = chainConfig[options.chain];
  const dailyVolume = options.createBalances();
  const logs = await options.getLogs({ target: router, eventAbi: FILLED_EVENT });
  for (const log of logs) {
    // What the user paid in: the venue's part plus the router fee. Refunds (unspent input) are not volume.
    dailyVolume.add(log.currencyIn, BigInt(log.spent) + BigInt(log.feeAmount), LABEL);
  }
  return { dailyVolume };
};

const adapter: SimpleAdapter = {
  version: 2,
  pullHourly: true,
  fetch,
  adapter: chainConfig,
  methodology: {
    Volume:
      "Input amount (venue part plus router fee) of every swap RouterHouse routed through its fill router, from the router's Filled events. Swaps that fill in Gully Core pools do not pass through the fill router and are not counted. Solana routes are not counted (no on-chain router event yet).",
  },
  breakdownMethodology: {
    Volume: {
      [LABEL]: "Swaps routed by RouterHouse to an outside venue through GullyCoreFillRouter, counted on the input token.",
    },
  },
};

export default adapter;
