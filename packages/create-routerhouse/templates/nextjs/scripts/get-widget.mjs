// Copies the RouterHouse widget file into public/ once (the copy-from-site path until @routerhouse/widget is on npm).
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
const FILE = 'public/routerhouse-widget-0.1.0.js';
if (!existsSync(FILE)) {
  mkdirSync('public', { recursive: true });
  const r = await fetch('https://app.routerhouse.xyz/vendor/routerhouse-widget/routerhouse-widget-0.1.0.js');
  if (!r.ok) { console.error(`widget download failed: ${r.status}`); process.exit(1); }
  writeFileSync(FILE, Buffer.from(await r.arrayBuffer()));
  console.log(`wrote ${FILE}`);
}
