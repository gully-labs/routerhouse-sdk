// One quote (0.001 ETH -> USDC on Base by default; tokens are addresses, the zero address is the native coin) with the venue comparison. `RouterHouse` is passed in so the same code runs in the page and in the test.
export async function compare(RouterHouse, { chainId = 8453, sell = '0x0000000000000000000000000000000000000000', buy = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', amount = '1000000000000000' } = {}) {
  const rh = new RouterHouse({ baseUrl: globalThis.ROUTERHOUSE_API });
  const q = await rh.quote({ chainId, inputToken: sell, outputToken: buy, amount });
  // Rows carry netOutAmount (amount out minus that route's network fee): the router ranks on it, `ranking.text` explains.
  return { best: q.route.venue, minOut: q.minOutAmount, ranking: q.ranking?.text ?? '', rows: q.venues.map((v) => ({ venue: v.venue, out: v.outAmount, net: v.netOutAmount ?? v.outAmount })) };
}
