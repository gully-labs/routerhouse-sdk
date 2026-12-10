# Vite starter

A Vite page with the swap widget and a table of every route the router compared.

```bash
npm install
npm run dev        # copies the SDK + widget from routerhouse.xyz/sdk/<version>/ first (hash-checked), then starts Vite
npm run build
```

`scripts/get-sdk.mjs` downloads the hosted, version-pinned SDK and widget once and refuses a file whose hash is not
the pinned one. When `@routerhouse/sdk` and `@routerhouse/widget` are on npm you may install them instead.
The visitor's own wallet signs every swap; this page holds no key.
