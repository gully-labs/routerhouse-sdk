// The Discord wire for bot.mjs: an HTTP endpoint for interactions (no gateway connection, no dependency).
//   DISCORD_PUBLIC_KEY=<hex> DISCORD_APP_ID=<id> node server.mjs      # POST /interactions on PORT (default 8788)
// Put its public https URL in your app's "Interactions Endpoint URL". Every request is checked against your app's
// public key (verify.mjs); a request that fails the check gets 401. The bot holds no wallet key and signs nothing.
// A quote can take longer than Discord's 3 seconds, so a command is answered "thinking" at once (type 5) and the
// message is filled in afterwards through the interaction's own webhook (no bot token needed for that).
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { verifyInteraction } from './verify.mjs';
import { commandMessage } from './bot.mjs';
import { client } from './rh.mjs';

export function createServer({ publicKey = process.env.DISCORD_PUBLIC_KEY ?? '', appId = process.env.DISCORD_APP_ID ?? '', rh = client(), discordApi = process.env.DISCORD_API_BASE ?? 'https://discord.com/api/v10', log = console.error, onDone = () => {} } = {}) {
  const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  return http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/healthz') return json(res, 200, { ok: true });
    if (req.method !== 'POST' || new URL(req.url, 'http://x').pathname !== '/interactions') return json(res, 404, { error: 'not found' });
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > 65536) return json(res, 413, { error: 'too large' }); chunks.push(c); }
    const raw = Buffer.concat(chunks);
    // the RAW body, exactly as received: a re-serialised object would not match the signature
    if (!verifyInteraction(raw, req.headers['x-signature-ed25519'], req.headers['x-signature-timestamp'], publicKey)) return json(res, 401, { error: 'invalid request signature' });
    let it; try { it = JSON.parse(raw.toString('utf8')); } catch { return json(res, 400, { error: 'bad json' }); }
    if (it.type === 1) return json(res, 200, { type: 1 }); // PING -> PONG
    if (it.type !== 2) return json(res, 200, { type: 4, data: { content: 'Commands: /quote and /venues.', flags: 64 } });
    json(res, 200, { type: 5 }); // "thinking…"; the answer follows below
    try {
      const message = await commandMessage(it, rh);
      const r = await fetch(`${discordApi}/webhooks/${encodeURIComponent(it.application_id ?? appId)}/${encodeURIComponent(it.token)}/messages/@original`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...message, allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(15_000) });
      if (!r.ok) log(`Discord answered ${r.status} to the follow-up`);
    } catch (e) { log(`follow-up failed: ${e.message}`); }
    onDone(it);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!/^[0-9a-f]{64}$/i.test(process.env.DISCORD_PUBLIC_KEY ?? '')) { console.error('set DISCORD_PUBLIC_KEY to the Public Key of your Discord app (64 hex characters)'); process.exit(2); }
  const port = Number(process.env.PORT ?? 8788);
  createServer().listen(port, () => console.log(`Discord interactions on http://localhost:${port}/interactions`));
}
