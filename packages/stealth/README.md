# @routerhouse/stealth (experimental, off, NOT OPEN YET)

Published under the npm dist-tag `experimental` only (`npm i @routerhouse/stealth@experimental`); `npm i @routerhouse/stealth`
without the tag installs nothing until it opens. `STEALTH_ENABLED` is `false` and `assertEnabled()` throws.

Fresh receive addresses for RouterHouse orders: ERC-5564 stealth addresses (scheme 1, secp256k1 with view tags) and the
ERC-6538 registry. `STEALTH_ENABLED` is `false`; nothing in the RouterHouse app, widget or client uses this package.

- The ERC-5564 Announcer `0x55649E01B5Df198D18D95b5cc5051630cfD45564` and ERC-6538 Registry
  `0x6538E6bf4B0eBd30A8Ea093027Ac2422ce5d6538` are deployed (same bytecode) on Ethereum, Base, BNB Chain, Robinhood
  Chain and Kinetiq Elysium (read 2026-12-08); not on Anubis or Gully Chain testnet.
- Flow: the user publishes a meta-address once (`registerKeysCall`), each order uses `generateStealthAddress(meta)` as
  its `recipient`, the wallet sends `announceCall(...)` so the user's other devices can find the funds by scanning
  `Announcement` logs with the viewing key (`checkStealthAddress`), and `computeStealthKey` gives the key that spends.
- Limits: a stealth address holds no gas; moving the funds out needs a paymaster or a gas top-up, and that step can
  link the addresses again. Amounts and timing stay public. The Gully ID wallet only signs RouterHouse swaps to the
  account itself on unapproved sites: a stealth recipient needs a written wallet exception first.
- Libraries: @noble/curves 1.9.7, @noble/hashes 1.8.0 (MIT). Tests: `npm test -w @routerhouse/stealth`.
