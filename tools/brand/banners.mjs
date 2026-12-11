// Makes the package banners in brand/npm/: one animated GIF (960x240, loops) and one still PNG (1920x480, the last
// frame at 2x) per package. The mark is brand/mark-roofline-on-dark.svg, a byte-identical copy of the RouterHouse kit
// file (tools/brand.test.mjs checks its hash). Fonts (Sora, Geist, Geist Mono, SIL OFL) are read from the kit, not
// committed. The route drawing shows what RouterHouse does: every venue on a chain is compared, one route is chosen.
//
//   node tools/brand/banners.mjs --kit <routerhouse-brand-2026-12-08 folder> [--chrome <chrome.exe>] [--only sdk,cli]
//
// Needs playwright-core (any recent version, not a dependency of this repo) and ffmpeg on PATH.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const BANNERS = [
  { id: 'repo', name: 'routerhouse-sdk', line: 'SDKs, CLI, widget and starters for the RouterHouse swap API' },
  { id: 'sdk', name: '@routerhouse/sdk', line: 'TypeScript client for the RouterHouse swap API' },
  { id: 'react', name: '@routerhouse/react', line: 'React hooks for quotes and orders' },
  { id: 'widget', name: '@routerhouse/widget', line: 'A swap box for any page: one script tag or React' },
  { id: 'react-native', name: '@routerhouse/react-native', line: 'The SDK plus a native swap sheet' },
  { id: 'cli', name: 'routerhouse', line: 'Quotes, venues and unsigned orders from your terminal' },
  { id: 'create-routerhouse', name: 'npm create routerhouse', line: 'Start a RouterHouse app in one command' },
  { id: 'mcp', name: '@routerhouse/mcp', line: 'Quotes and unsigned orders for AI agents' },
  { id: 'stealth', name: '@routerhouse/stealth', line: 'Experimental, switched off: stealth addresses' },
  { id: 'python', name: 'routerhouse (Python)', line: 'Python client for the RouterHouse swap API' },
  { id: 'go', name: 'routerhouse (Go)', line: 'Go client for the RouterHouse swap API' },
];

const ROOT = new URL('../../', import.meta.url);
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };

function page(b, kitDir) {
  const mark = readFileSync(new URL('brand/mark-roofline-on-dark.svg', ROOT), 'utf8');
  const font = (f) => pathToFileURL(join(kitDir, 'fonts', f)).href;
  // three venue paths from "in" to "out"; the middle one is the chosen route
  const P = ['M 640 120 C 700 120 720 64 780 64 C 840 64 860 120 920 120',
    'M 640 120 L 920 120',
    'M 640 120 C 700 120 720 176 780 176 C 840 176 860 120 920 120'];
  const dur = 3.6;
  const scan = P.map((d, i) => `
    <path d="${d}" class="ln${i === 1 ? ' pick' : ''}"/>
    <circle r="4" class="dot"><animateMotion dur="1.2s" begin="${(i * 0.15).toFixed(2)}s" fill="freeze" path="${d}"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur="1.2s" begin="${(i * 0.15).toFixed(2)}s" fill="freeze"/></circle>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Sora;font-weight:600;src:url(${font('sora-latin-600-normal.woff2')})}
@font-face{font-family:Geist;font-weight:400;src:url(${font('geist-sans-latin-400-normal.woff2')})}
@font-face{font-family:Geist;font-weight:500;src:url(${font('geist-sans-latin-500-normal.woff2')})}
@font-face{font-family:'Geist Mono';font-weight:500;src:url(${font('geist-mono-latin-500-normal.woff2')})}
html,body{margin:0;width:960px;height:240px;background:#0F0E0B;overflow:hidden}
.c{position:absolute;inset:0;background-image:linear-gradient(#181611 1px,transparent 1px),linear-gradient(90deg,#181611 1px,transparent 1px);background-size:24px 24px}
.l{position:absolute;left:40px;top:36px}
.brand{display:flex;align-items:center;gap:12px}.brand svg{width:44px;height:44px;display:block}
.w{font:600 24px/1 Sora;color:#FEF4E3;letter-spacing:-.01em}.by{font:500 13px/1 Geist;color:#B5AA94;margin-left:4px}
.n{font:500 32px/1.1 'Geist Mono';color:#FEF4E3;margin-top:28px;letter-spacing:-.02em}
.t{font:400 18px/1.3 Geist;color:#E6DAC3;margin-top:12px;max-width:560px}
.u{position:absolute;right:40px;bottom:20px;font:500 12px/1 'Geist Mono';color:#B5AA94}
svg.r{position:absolute;left:0;top:0}
.ln{fill:none;stroke:#48422F;stroke-width:2}
.pick{stroke:#FD7716;stroke-width:3;stroke-dasharray:300;stroke-dashoffset:300}
.dot{fill:#FEF4E3}
.node{fill:#0F0E0B;stroke:#FEF4E3;stroke-width:2}.v{fill:#211E17;stroke:#48422F;stroke-width:2}
.lbl{font:500 11px 'Geist Mono';fill:#B5AA94}
</style></head><body><div class="c"></div>
<div class="l"><div class="brand">${mark}<span class="w">RouterHouse</span><span class="by">by Gully Core</span></div>
<div class="n">${b.name}</div><div class="t">${b.line}</div></div>
<svg class="r" width="960" height="240" viewBox="0 0 960 240">
${scan}
<path d="${P[1]}" class="pick"><animate attributeName="stroke-dashoffset" from="300" to="0" begin="1.5s" dur="0.7s" fill="freeze"/></path>
<circle r="6" fill="#FD7716" opacity="0"><animateMotion dur="0.9s" begin="2.2s" fill="freeze" path="${P[1]}"/><set attributeName="opacity" to="1" begin="2.2s"/></circle>
<rect class="v" x="768" y="52" width="24" height="24" rx="6"/><rect class="v" x="768" y="108" width="24" height="24" rx="6"/><rect class="v" x="768" y="164" width="24" height="24" rx="6"/>
<circle class="node" cx="640" cy="120" r="9"/><circle class="node" cx="920" cy="120" r="9"/>
<text class="lbl" x="640" y="150" text-anchor="middle">in</text><text class="lbl" x="920" y="150" text-anchor="middle">out</text>
<text class="lbl" x="780" y="40" text-anchor="middle">every venue compared</text>
</svg><div class="u">routerhouse.xyz</div></body></html>`.replace('$DUR', dur);
}

export async function make({ kitDir, chrome, only }) {
  const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core');
  const browser = await chromium.launch({ executablePath: chrome });
  const out = [];
  try {
    for (const b of BANNERS.filter((x) => !only || only.includes(x.id))) {
      const tmp = mkdtempSync(join(tmpdir(), 'rh-banner-'));
      const html = join(tmp, 'b.html');
      writeFileSync(html, page(b, kitDir));
      for (const scale of [1, 2]) {
        const ctx = await browser.newContext({ viewport: { width: 960, height: 240 }, deviceScaleFactor: scale });
        const p = await ctx.newPage();
        await p.goto(pathToFileURL(html).href);
        await p.evaluate(() => document.fonts.ready);
        const svg = await p.$('svg.r');
        await svg.evaluate((s) => s.pauseAnimations());
        if (scale === 2) {
          await svg.evaluate((s) => s.setCurrentTime(3.2));
          await p.screenshot({ path: fileURLToPath(new URL(`brand/npm/${b.id}.png`, ROOT)) });
        } else {
          // 36 frames at 10 fps = 3.6 s per loop; the last frames hold the chosen route
          for (let f = 0; f < 36; f++) {
            await svg.evaluate((s, t) => s.setCurrentTime(t), f / 10);
            await p.screenshot({ path: join(tmp, `f${String(f).padStart(3, '0')}.png`) });
          }
        }
        await ctx.close();
      }
      const gif = fileURLToPath(new URL(`brand/npm/${b.id}.gif`, ROOT));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '10', '-i', join(tmp, 'f%03d.png'),
        '-vf', 'split[a][b];[a]palettegen=max_colors=48:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
        '-loop', '0', gif]);
      rmSync(tmp, { recursive: true, force: true });
      out.push({ id: b.id, gif: statSync(gif).size, png: statSync(fileURLToPath(new URL(`brand/npm/${b.id}.png`, ROOT))).size });
    }
  } finally { await browser.close(); }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const kitDir = arg('--kit');
  if (!kitDir) { console.error('usage: node tools/brand/banners.mjs --kit <brand folder> [--chrome <path>] [--only a,b]'); process.exit(2); }
  const r = await make({ kitDir, chrome: arg('--chrome'), only: arg('--only')?.split(',') });
  console.table(r.map((x) => ({ ...x, gif: `${(x.gif / 1024).toFixed(1)} KB`, png: `${(x.png / 1024).toFixed(1)} KB` })));
}
