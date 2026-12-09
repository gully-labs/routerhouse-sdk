// Register this backend's webhook URL for your API key, then send one test event. Run on your server:
//   ROUTERHOUSE_API_KEY=... node setup-webhook.mjs https://your-server.example/webhooks/routerhouse
// The signing secret is printed ONCE: put it in ROUTERHOUSE_WEBHOOK_SECRET. (Or do the same in the dashboard:
// https://app.routerhouse.xyz/dashboard/#webhooks.)
import { rh } from './routerhouse.mjs';

const url = process.argv[2];
if (!url || !process.env.ROUTERHOUSE_API_KEY) { console.error('usage: ROUTERHOUSE_API_KEY=... node setup-webhook.mjs https://your-server.example/webhooks/routerhouse'); process.exit(2); }
const ep = await rh('/v1/webhooks', { method: 'POST', body: { url, events: ['order.filled', 'order.failed', 'order.expired'] } });
console.log(`endpoint ${ep.id} for ${ep.url}`);
console.log(`ROUTERHOUSE_WEBHOOK_SECRET=${ep.secret}   <- shown once; keep it secret`);
const t = await rh(`/v1/webhooks/${ep.id}/test`, { method: 'POST' });
console.log(t.delivered ? `test event delivered (${t.status}, ${t.ms} ms)` : `test event NOT delivered: ${t.error ?? t.status} (is the server up and public?)`);
