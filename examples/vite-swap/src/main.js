import { RouterHouse } from './vendor/routerhouse-sdk.mjs';
import { compare, errorText, PAIRS } from './quote.js';

// The widget is the swap box (the visitor's own wallet signs). Below it: every route the router compared, after its
// network fee, with the fair-price verdict and the checks. The chain picker asks again and moves the widget too.
const $ = (id) => document.getElementById(id);
const el = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
const pick = $('chain');
for (const [id, p] of Object.entries(PAIRS)) { const o = el('option', p.name); o.value = id; pick.append(o); }
pick.value = '8453';

async function show(chainId) {
  const p = PAIRS[chainId]; const table = $('venues'); const facts = $('facts');
  table.replaceChildren(el('caption', `Asking for ${p.label} → ${p.symbol} on ${p.name}…`)); facts.replaceChildren();
  try {
    const r = await compare(RouterHouse, { chainId: Number(chainId) });
    if (String(pick.value) !== String(chainId)) return; // the visitor moved on
    table.replaceChildren(el('caption', r.ranking || 'Routes compared, after network fee'), ...r.rows.map((v) => {
      const tr = document.createElement('tr');
      tr.append(el('td', v.name), el('td', `${(Number(v.net) / 10 ** p.decimals).toFixed(4)} ${p.symbol} after network fee`), el('td', v.chosen ? 'chosen' : ''));
      return tr;
    }));
    const share = el('a', 'Share card'); share.href = r.share; share.target = '_blank'; share.rel = 'noopener';
    facts.append(
      el('li', `At least ${(Number(r.minOut) / 10 ** p.decimals).toFixed(4)} ${p.symbol}`),
      ...(r.fairPrice ? [el('li', `Fair price: ${r.fairPrice.verdict}. ${r.fairPrice.text}`)] : []),
      ...(r.checks ? [el('li', `Checks: ${r.checks.summary}. ${r.checks.text}`)] : []),
      ...(r.tradable ? [] : [el('li', `No order can be built: ${r.tradableReason}`)]),
    );
    const li = document.createElement('li'); li.append(share); facts.append(li);
  } catch (e) { table.replaceChildren(el('caption', errorText(e))); }
}
pick.addEventListener('change', () => {
  const w = $('swap'); w.removeAttribute('sell'); w.removeAttribute('buy'); w.setAttribute('chain', pick.value); // the widget picks that chain's default pair
  show(pick.value);
});
show(pick.value);
