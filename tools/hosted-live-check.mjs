// Checks the hosted builds as served: every file in the build answers at routerhouse.xyz with the same hash, CORS,
// CORP and a long immutable cache; manifest.json and /w.js answer. Run after the sites release (exit 1 on a problem).
import { hostedFiles, manifest, sri, ORIGIN } from './build-hosted.mjs';
const base = process.env.HOSTED_ORIGIN || ORIGIN;
let bad = 0; const fail = (m) => { console.error('FAIL ' + m); bad++; };
const files = await hostedFiles();
for (const f of files) {
  const r = await fetch(`${base}/${f.path}`, { headers: { origin: 'https://example.com' } });
  if (!r.ok) { fail(`${f.path}: HTTP ${r.status}`); continue; }
  const got = sri(Buffer.from(await r.arrayBuffer()));
  if (got !== sri(f.bytes)) fail(`${f.path}: served ${got}, built ${sri(f.bytes)}`);
  if (r.headers.get('access-control-allow-origin') !== '*') fail(`${f.path}: Access-Control-Allow-Origin is not *`);
  if (r.headers.get('cross-origin-resource-policy') !== 'cross-origin') fail(`${f.path}: Cross-Origin-Resource-Policy is not cross-origin`);
  if (!/immutable/.test(r.headers.get('cache-control') ?? '')) fail(`${f.path}: Cache-Control is not immutable (${r.headers.get('cache-control')})`);
  if (!/javascript/.test(r.headers.get('content-type') ?? '')) fail(`${f.path}: content-type ${r.headers.get('content-type')}`);
  console.log(`ok   ${f.path}`);
}
const m = await fetch(`${base}/sdk/manifest.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
if (!m) fail('sdk/manifest.json does not answer');
else for (const e of manifest(files).files) if (!m.files.some((x) => x.path === e.path && x.integrity === e.integrity)) fail(`manifest lacks ${e.path} with ${e.integrity}`);
const w = await fetch(`${base}/w.js`);
if (!w.ok) fail(`w.js: HTTP ${w.status}`);
process.exit(bad ? 1 : 0);
