// Solana through RouterHouse (live since 2026-12-09): the same two calls as on EVM, with mints instead of 0x addresses.
//   node solana.mjs [amountInLamports] [takerPublicKey]
// /v1/quote answers the route (routePlan legs, outAmount, minOutAmount, the router fee inside the amounts).
// /v1/order with a taker answers a base64 versioned transaction for the USER'S OWN Solana wallet (Phantom, Solflare,
// Backpack) to sign; this example never signs and never holds a key. Orca is not offered on Solana.
import { quote, order } from './routerhouse.mjs';

export const SOL = 'So11111111111111111111111111111111111111112';
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

export const solanaQuote = ({ inputMint = SOL, outputMint = USDC, amount }) => quote({ chainId: 'solana', inputMint, outputMint, amount: String(amount) });
export const solanaOrder = ({ inputMint = SOL, outputMint = USDC, amount, taker }) => order({ chainId: 'solana', inputMint, outputMint, amount: String(amount), taker });

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('solana.mjs')) {
  const [amount = '10000000', taker] = process.argv.slice(2);
  const q = await solanaQuote({ amount });
  console.log(`${amount} lamports SOL -> ${q.outAmount} USDC base units (at least ${q.minOutAmount ?? q.otherAmountThreshold})`);
  console.log(`route: ${(q.routePlan ?? []).map((l) => l.venue).join(' + ')}`);
  if (taker) {
    const o = await solanaOrder({ amount, taker });
    console.log(`unsigned transaction for ${taker}: ${String(o.transaction).length} base64 characters, valid until block height ${o.lastValidBlockHeight ?? '?'}`);
  } else console.log('pass your Solana public key as the second argument to build the unsigned transaction');
}
