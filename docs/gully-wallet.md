# Swapping with the Gully Wallet

Most sites are not reviewed by Gully. On those sites the Gully Wallet signs only a RouterHouse swap that it can read
exactly, plus the approval that swap needs. It asks for the user's passkey every time. The site's origin is shown in the
approval window, with "this site is not reviewed by Gully".

The swap networks are switched on per chain. Base, BNB Chain and Robinhood Chain are open now. A network that is not open answers 4902 (unsupported chain).

For the wallet to sign, send the order the way RouterHouse builds it:

1. **taker = recipient = the wallet account.** Use the address from `eth_accounts`. A swap that pays any other address is refused.
2. **Send a sell as one batch.** Put the approvals and the swap in one `wallet_sendCalls` batch, approvals first:
   `[approve, swap]` (outside venues) or `[approve Permit2, Permit2 approve, swap]` (Gully Core pools). The user
   confirms once, with one passkey tap, and the calls run all or nothing. Each approval is for the exact input amount
   of that swap, to the chain's fill router or to Permit2, so the swap uses all of it and nothing stays approved
   afterwards. Unlimited approvals are refused.
3. **A Permit2 allowance ends with the swap.** For Gully Core pool routes with an ERC-20 input, the Permit2 approval
   must expire no later than the swap's own deadline (the deadline is at most 1 hour ahead). An approval sent on its
   own, without the swap, may last at most 1 hour. Anything longer is refused.
   Permit2 *signatures* (typed data) are not signed on these sites; use the approval above.
4. **Change nothing in the transaction.** No extra calls after the swap, no other contract, no integrator fee.
5. **Keep the price close.** The wallet checks a fresh RouterHouse quote and refuses a minimum more than 5 % under the
   best price now. Use `slippageBps: "auto"` or a small value.

Anything else from such a site is refused with a plain message (`rpcCode` 4100), and nothing is signed. That includes
plain transfers, other contracts, message signing and one-tap keys.
