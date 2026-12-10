import { RouterHouse } from './vendor/routerhouse-sdk.mjs';
import { compare } from './quote.js';

// The widget is the swap box (the visitor's own wallet signs). Below it: every route the router compared.
const table = document.getElementById('venues');
try {
  const { rows, best } = await compare(RouterHouse);
  table.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr');
    for (const t of [r.venue, (Number(r.out) / 1e6).toFixed(4) + ' USDC', r.venue === best ? 'chosen' : '']) { const td = document.createElement('td'); td.textContent = t; tr.append(td); }
    return tr;
  }));
} catch (e) { table.textContent = `No quote: ${e.message}`; }
