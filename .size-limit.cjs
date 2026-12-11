// Size budgets per package (npx size-limit, after npm run build). Sizes are minified + gzip (brotli off), measured by
// esbuild as a user's bundler would see them. `import` entries check tree-shaking: a site that imports one function
// must not pay for the rest. Peer dependencies (react) are left out of the measure. Raise a budget only on purpose.
module.exports = [
  { name: '@routerhouse/sdk (everything)', path: 'packages/sdk/dist/index.js', import: '*', limit: '17 kB', brotli: false },
  { name: '@routerhouse/sdk: RouterHouse client only', path: 'packages/sdk/dist/index.js', import: '{ RouterHouse }', limit: '6 kB', brotli: false },
  { name: '@routerhouse/sdk: verifyWebhook only (tree-shaking)', path: 'packages/sdk/dist/index.js', import: '{ verifyWebhook }', limit: '1 kB', brotli: false },
  { name: '@routerhouse/sdk: executeOrder + eip1193Sender', path: 'packages/sdk/dist/index.js', import: '{ RouterHouse, executeOrder, eip1193Sender }', limit: '9 kB', brotli: false },
  { name: '@routerhouse/sdk/viem', path: 'packages/sdk/dist/viem.js', import: '{ executeOrderWithViem }', limit: '9 kB', brotli: false },
  { name: '@routerhouse/sdk/ethers', path: 'packages/sdk/dist/ethers.js', import: '{ executeOrderWithEthers }', limit: '9 kB', brotli: false },
  { name: '@routerhouse/sdk/solana', path: 'packages/sdk/dist/solana.js', import: '{ executeSolanaOrder }', limit: '7 kB', brotli: false },
  { name: '@routerhouse/react', path: 'packages/react/dist/index.js', import: '*', ignore: ['react', 'react/jsx-runtime'], limit: '20 kB', brotli: false },
  { name: '@routerhouse/widget <routerhouse-swap> script', path: 'packages/widget/dist/routerhouse-widget.js', limit: '60 kB', brotli: false },
  { name: '@routerhouse/widget kit script', path: 'packages/widget/dist/routerhouse-kit.js', limit: '60 kB', brotli: false },
];
