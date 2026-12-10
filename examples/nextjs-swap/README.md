# Next.js swap page

```sh
cp .env.example .env.local      # ROUTERHOUSE_API_KEY is optional; the webhook secret only when you add a webhook
npm install
npm run dev                     # downloads the widget file into public/ once, then starts Next
```

- `app/page.tsx`: the swap widget (the visitor's wallet signs) and a quote box that calls your own server route.
- `app/api/quote/route.ts`: quotes from your server, so your key never reaches the browser.
- `app/api/routerhouse-webhook/route.ts`: receives `order.filled` / `order.failed` / `order.expired`, checks the
  `RouterHouse-Signature` header. Add the URL at https://app.routerhouse.xyz/dashboard/#webhooks.
- Installs only published packages (next, react). When `@routerhouse/sdk` and `@routerhouse/widget` are on npm, swap
  `lib/routerhouse.ts` for the SDK and load the widget from the package.
