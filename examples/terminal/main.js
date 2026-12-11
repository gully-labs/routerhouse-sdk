// Trading terminal: a live price chart and a Trade / Route / Orders drawer on the RouterHouse Order API.
// The chart has two sources, both real: "Live" is the price of each quote since the page opened (one every 10 s);
// "History" is the chart the API's coin facts carry for the token (EVM chains, when the API has one).
// Orders are the swaps you sent from this tab, with the state the chain reports. Every figure on this page comes from the API or the chain.
import { quote, tokensOf, findToken, toUnits, fromUnits, fmt, pct, toDemoError, isStable, api, txUrl, pricePoints } from '../demo-kit/core.js';
import { put, shell, h, icon, tokenMark, venueTable, checks, feeLines, review, latest, onChain, skeleton, empty, tag, sentSwaps, onSent, srcTag, recordedNote, routeBeams } from '../demo-kit/ui.js';
import { lineChart } from '../demo-kit/chart.js';

const $ = (id) => document.getElementById(id);
const app = shell({ id: 'terminal' });
const usd = (v) => '$' + v.toLocaleString('en-US', { maximumFractionDigits: v >= 100 ? 2 : v >= 1 ? 4 : 6 });
const chart = lineChart($('chart'), { label: 'Price in US dollars', format: usd });
const st = { base: null, usd: null, side: 'buy', q: null, px: null, hist: null, histNote: '', range: 'live', first: null };

// ---- pair per chain: the chain's coin against its dollar stablecoin ----
function setPair(chain) {
  const t = tokensOf(chain.id);
  st.base = t[0]; st.usd = t.find(isStable) ?? t[1]; st.q = null; st.px = pricePoints(`${chain.id}:${st.base.symbol}/${st.usd.symbol}`); st.hist = null; st.first = null; st.histNote = '';
  $('pair').textContent = `${st.base.symbol} / ${st.usd.symbol} · ${chain.name}`; $('price').textContent = ' '; put($('chg'), );
  for (const id of ['s-venue', 's-n', 's-imp', 's-q']) $(id).textContent = ' ';
  $('amt').value = st.side === 'buy' ? '25' : (chain.family === 'solana' ? '0.1' : '0.01');
  paintSide(); paintChart(); tick(); setTimeout(tick, 3000); ask(); loadHistory(chain);
}
function paintSide() {
  const [tin, tout] = st.side === 'buy' ? [st.usd, st.base] : [st.base, st.usd];
  put($('tin'), tokenMark(tin, 24), tin.symbol); put($('tout'), tokenMark(tout, 24), tout.symbol);
  $('buy').classList.toggle('on', st.side === 'buy'); $('sell').classList.toggle('on', st.side === 'sell');
  $('go').textContent = `Review ${st.side === 'buy' ? 'buy' : 'sell'} in wallet`;
}
const pairOf = () => (st.side === 'buy' ? [st.usd, st.base] : [st.base, st.usd]);

// ---- the price line: one small quote every 10 s ----
let ticking = false;
async function tick() {
  if (ticking || document.hidden) return; ticking = true;
  const chain = app.chain(); const base = st.base;
  try {
    const unit = chain.family === 'solana' ? '0.1' : chain.id === 99901 ? '1' : '0.05';
    const q = await quote({ chainId: chain.id, tin: st.base, tout: st.usd, amount: toUnits(unit, st.base.decimals) });
    if (base !== st.base) return;
    app.apiDown(Boolean(q.recorded));
    const p = Number(fromUnits(q.outAmount, q.tout.decimals)) / Number(fromUnits(q.inAmount, q.tin.decimals));
    if (!q.recorded) { st.px.add(p); st.first ??= p; }
    $('price').textContent = usd(p);
    const d = st.first ? ((p - st.first) / st.first) * 100 : 0;
    put($('chg'), q.recorded ? srcTag(q) : st.px.all().length > 1 && st.first !== p ? h('span', { class: `chip ${d >= 0 ? 'up' : 'down'}` }, `${d >= 0 ? '+' : ''}${d.toFixed(2)} % since you opened this page`) : tag('live', 'Live'));
    $('s-venue').textContent = q.chosen || 'RouterHouse'; $('s-n').textContent = q.family === 'solana' ? `${q.legs.length} step route` : String(q.venues.length);
    $('s-imp').textContent = q.impactBps === null ? 'not stated' : pct(q.impactBps); put($('s-q'), q.recorded ? srcTag(q) : tag('live', `Live · ${q.ms} ms`));
    if (st.range === 'live') paintChart();
  } catch (e) {
    const d = toDemoError(e); if (d.offline) app.apiDown(true);
    if (!st.px.all().length) { $('price').textContent = 'No price'; put($('s-q'), tag('warn', d.offline ? 'API not reachable' : 'No quote')); }
  } finally { ticking = false; }
}
setInterval(tick, 10000);
async function loadHistory(chain) {
  if (chain.family !== 'evm') { st.histNote = 'The API has no price history for Solana tokens yet. The Live line is every quote since you opened this page.'; if (st.range === 'hist') paintChart(); return; }
  const base = st.base; const wrapped = base.native ? tokensOf(chain.id).find((t) => /^W/.test(t.symbol) && t.symbol.slice(1) === base.symbol) : base;
  try {
    const f = wrapped ? await api(`/v1/tokens/${chain.id}/${wrapped.id}`) : null;
    if (base !== st.base) return;
    const pts = f?.chart?.points ?? [];
    st.hist = pts.length > 1 ? pts : null; st.histNote = pts.length > 1 ? `${wrapped.symbol} in US dollars, ${f.chart.range ?? ''}. ${f.chart.text ?? ''}`.trim() : (f?.chart?.text || 'The API has no price history for this token yet.');
  } catch { st.histNote = 'The price history could not be read.'; }
  if (st.range === 'hist') paintChart();
}
function paintChart() {
  $('r-live').classList.toggle('on', st.range === 'live'); $('r-hist').classList.toggle('on', st.range === 'hist');
  $('r-live').setAttribute('aria-selected', st.range === 'live'); $('r-hist').setAttribute('aria-selected', st.range === 'hist');
  if (st.range === 'live') { const live = st.px.all(); chart.set(live, document.body.classList.contains('is-offline') ? 'API not reachable: no price to draw.' : 'The line starts with the second quote, in a few seconds.'); $('cnote').textContent = `Live: the price of each quote in the last 24 hours, kept in this browser (${live.length} so far, one more every 10 s).`; }
  else { chart.set(st.hist ?? [], st.histNote || 'Reading the price history…'); $('cnote').textContent = st.hist ? st.histNote : ' '; }
}
$('r-live').addEventListener('click', () => { st.range = 'live'; paintChart(); });
$('r-hist').addEventListener('click', () => { st.range = 'hist'; paintChart(); });

// ---- trade ----
const run = latest(async (signal) => {
  const chain = app.chain(); const [tin, tout] = pairOf(); const amount = toUnits($('amt').value, tin.decimals);
  const idle = (text) => { st.q = null; $('out').textContent = '0'; $('hint').textContent = text; put($('fees'), ); $('go').disabled = true; paintRoute(); };
  if (!amount) return idle($('amt').value.trim() ? 'That is not an amount.' : 'Type an amount.');
  $('hint').textContent = 'Asking every venue…'; $('go').disabled = true;
  try {
    const q = await quote({ chainId: chain.id, tin, tout, amount, signal });
    if (signal.aborted) return;
    st.q = q; $('out').textContent = fmt(q.outAmount, tout.decimals);
    put($('hint'), srcTag(q), q.recorded ? ` ${recordedNote(q)}` : ` · at least ${fmt(q.minOut, tout.decimals)} ${tout.symbol}`);
    put($('fees'), feeLines(q)); $('go').disabled = !q.tradable; paintRoute();
  } catch (e) { if (signal.aborted) return; const d = toDemoError(e); if (d.offline) app.apiDown(true); idle(d.message); }
});
const ask = () => run();
$('amt').addEventListener('input', ask);
for (const s of ['buy', 'sell']) $(s).addEventListener('click', () => { if (st.side === s) return; st.side = s; $('amt').value = s === 'buy' ? '25' : (app.chain().family === 'solana' ? '0.1' : '0.01'); paintSide(); ask(); });
$('go').addEventListener('click', () => { const chain = app.chain(); const [tin, tout] = pairOf(); const amount = toUnits($('amt').value, tin.decimals); if (amount) review(() => quote({ chainId: chain.id, tin, tout, amount })); });
setInterval(() => { if (st.q && !document.hidden && !document.querySelector('dialog[open]')) ask(); }, 20000);

// ---- drawer tabs ----
const TABS = ['trade', 'route', 'orders'];
function tab(name) { for (const t of TABS) { $('t-' + t).classList.toggle('on', t === name); $('t-' + t).setAttribute('aria-selected', t === name); $('p-' + t).hidden = t !== name; } }
for (const t of TABS) $('t-' + t).addEventListener('click', () => tab(t));
function paintRoute() {
  put($('p-route'), ...(st.q ? [h('div', { class: 'panel' }, routeBeams(st.q)), h('div', { class: 'panel' }, venueTable(st.q)), h('h3', {}, 'Checks'), checks(st.q)] : [empty('route', 'Route', 'Type an amount on the Trade tab. The route and every venue compared show here.')]));
}
function paintOrders() {
  const list = sentSwaps();
  $('t-orders').textContent = list.length ? `Orders (${list.length})` : 'Orders';
  put($('p-orders'), list.length ? h('ul', { class: 'orders' }, list.map((o) => h('li', {}, h('div', { class: 'row' }, h('b', {}, `${fmt(o.inAmount, o.tin.decimals)} ${o.tin.symbol} to ${o.tout.symbol}`), tag(o.status === 'success' ? 'ok' : o.status === 'sent' || o.status === 'pending' ? 'warn' : 'bad', o.status === 'success' ? 'Done' : o.status === 'sent' || o.status === 'pending' ? 'Sent' : 'Failed')), h('div', { class: 'row muted' }, h('span', {}, `${o.chain.name} · ${new Date(o.at).toLocaleTimeString('en-GB')}`), h('a', { href: txUrl(o.chain, o.hash), target: '_blank', rel: 'noopener' }, 'Explorer')))))
    : empty('clock', 'No orders yet', 'Swaps you send from this tab show here with their on-chain state. The list is not stored: it ends when you close the tab.'));
}
onSent(paintOrders); paintOrders(); paintRoute();
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
onChain(setPair);
setPair(app.chain());
void findToken; void skeleton; void icon;
