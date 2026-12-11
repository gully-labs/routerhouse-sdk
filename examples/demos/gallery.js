// The demos gallery (direction B: a list on the left, one open demo on the right). The line at the top is one real
// quote from the Order API; when the API cannot be reached it says so and shows no number.
import { quote, findToken, toUnits, fmt, toDemoError, REPO, KIT } from './demo-kit/core.js';
import { put, shell, h, icon, tag, skeleton, venueMark, srcTag, codeBox, templateLines } from './demo-kit/ui.js';
import { DEMOS } from './demo-kit/demos.js';

const app = shell({ name: 'All demos', icon: 'grid', home: './', chains: [8453], wallet: false });
const built = await fetch('./build.json').then((r) => r.json()).catch(() => ({ routes: DEMOS.map((d) => d.id) }));

// ---- one real quote at the top ----
const live = document.getElementById('live');
async function liveQuote() {
  put(live, skeleton(2));
  const tin = findToken(8453, 'ETH'), tout = findToken(8453, 'USDC');
  try {
    const q = await quote({ chainId: 8453, tin, tout, amount: toUnits('0.1', 18) });
    app.apiDown(Boolean(q.recorded));
    put(live, h('div', { class: 'row' }, srcTag(q), h('span', { class: 'muted' }, q.recorded ? `${fmt(q.inAmount, 18)} ETH on Base` : `${fmt(q.inAmount, 18)} ETH on Base · ${q.ms} ms`)), h('b', {}, `${fmt(q.outAmount, 6, 2)} USDC`),
      h('div', { class: 'vline' }, venueMark(q.chosen, 16), h('span', {}, `${q.chosen} ${q.recorded ? 'gave' : 'gives'} the most of ${q.venues.length} routes, after network fees`)));
  } catch (e) {
    const d = toDemoError(e); if (d.offline) app.apiDown(true);
    put(live, h('div', { class: 'row' }, tag('warn', d.offline ? 'API not reachable' : 'No quote')), h('span', { class: 'muted' }, d.offline ? 'The RouterHouse servers do not answer right now. The demos open, and say the same.' : d.message));
  }
}
liveQuote(); setInterval(() => { if (!document.hidden) liveQuote(); }, 30000);

// ---- list + open demo ----
const list = document.getElementById('list'); const open = document.getElementById('open');
let cur = DEMOS.find((d) => d.id === location.hash.slice(1)) ?? DEMOS[0];
function paint() {
  put(list, ...DEMOS.map((d) => h('button', { type: 'button', 'aria-current': String(d === cur), onclick: () => { cur = d; history.replaceState(null, '', '#' + d.id); paint(); if (matchMedia('(max-width:899px)').matches) open.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } }, icon(d.icon, 20), h('span', { class: 'tt' }, h('b', {}, d.name), h('small', {}, d.stack)), built.routes.includes(d.id) ? null : tag('soon', 'Not in this build'))));
  const ok = built.routes.includes(cur.id);
  put(open, 
    h('div', { class: 'row' }, icon(cur.icon, 24), h('h2', {}, cur.name), h('span', { class: 'sp' }), h('span', { class: 'chip' }, cur.stack)),
    h('p', {}, cur.what), h('ul', { class: 'ticks' }, cur.points.map((p) => h('li', {}, icon('check'), h('span', {}, p)))),
    h('div', { class: 'acts' }, ok ? h('a', { class: 'btn p', href: `./${cur.id}/` }, icon('play'), 'Open the demo') : h('span', { class: 'btn', 'aria-disabled': 'true' }, 'Not in this build'),
      h('a', { class: 'btn', href: `${REPO}/tree/main/examples/${cur.folder}`, target: '_blank', rel: 'noopener' }, icon('code'), 'View code'),
      h('a', { class: 'btn', href: 'https://docs.routerhouse.xyz/', target: '_blank', rel: 'noopener' }, icon('file'), 'Docs')),
    codeBox(templateLines(cur), 'Use this template'),
    h('p', { class: 'risk' }, 'Every demo swap pays the RouterHouse router fee (0.15 % on venues outside Gully Core pools). Where a chain takes an integrator fee the demos add their own: 0.10 % on Solana today, to RouterHouse. Each review shows the fee lines before you sign.'));
}
paint();
void KIT;
