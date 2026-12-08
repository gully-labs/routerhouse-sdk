# Quickstart: new project

```sh
npm create routerhouse@latest my-app                     # Node script that quotes a swap with @routerhouse/sdk
npm create routerhouse@latest my-app -- --template web   # a page with the <routerhouse-swap> widget
```

Options: `--template node|web`, `--chain <short name or id>` (any chain the API serves). Then `cd my-app && npm install && npm run
quote` (node) or `npm start` (web, serves on http://127.0.0.1:5173). The starter never asks for a key: put a Gully RPC
key in `ROUTERHOUSE_API_KEY` if you have one.
