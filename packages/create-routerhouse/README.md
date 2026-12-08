# create-routerhouse

```sh
npm create routerhouse@latest my-app                     # Node script that quotes a swap with @routerhouse/sdk
npm create routerhouse@latest my-app -- --template web   # a page with the <routerhouse-swap> widget
```

Options: `--template node|web`, `--chain <short name or id>` (any chain RouterHouse serves, read from the API). No dependencies. It never asks for a key:
put a Gully RPC key in `ROUTERHOUSE_API_KEY` if you have one. RouterHouse never signs. MIT.
