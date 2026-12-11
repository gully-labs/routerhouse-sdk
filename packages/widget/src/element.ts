// <routerhouse-swap>: a swap box for any web page. One script tag, or `import '@routerhouse/widget'`.
// It never signs: every transaction goes to the wallet the visitor picks (EIP-6963 wallets such as the Gully Wallet,
// MetaMask, Rabby, or window.ethereum), and the wallet asks the visitor. No innerHTML with data from the network.
import {
  RouterHouse, RouterHouseError, isEvmChain, FALLBACK_CHAINS, tokensFor, chainName, executeOrder, eip1193Sender, formatUnits, parseUnits, bps,
  type Quote, type TokenInfo, type Address, type ChainIdentity,
} from '@routerhouse/sdk';
import { CSS } from './styles.js';

interface Eip1193 { request(a: { method: string; params?: unknown[] }): Promise<unknown> }
interface WalletEntry { name: string; icon: string | null; rdns: string; provider: Eip1193 }

const GULLY_RDNS = 'xyz.gullyid.wallet';

let shared: CSSStyleSheet | null | undefined;
function sheet(): CSSStyleSheet | null {
  if (shared !== undefined) return shared;
  try {
    const s = new CSSStyleSheet();
    s.replaceSync(CSS);
    shared = 'adoptedStyleSheets' in Document.prototype ? s : null;
  } catch { shared = null; }
  return shared;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string | null>): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
    else if (k in e && k !== 'list') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const c of kids) if (c !== null) e.append(c);
  return e;
}

const SVG = 'http://www.w3.org/2000/svg';
const ICONS: Record<string, string[]> = {
  down: ['m6 9 6 6 6-6'],
  flip: ['m21 16-4 4-4-4', 'M17 20V4', 'm3 8 4-4 4 4', 'M7 4v16'],
  check: ['M20 6 9 17l-5-5'],
  book: ['M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20'],
  out: ['M15 3h6v6', 'M10 14 21 3', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'],
  x: ['M18 6 6 18', 'm6 6 12 12'],
};
/** A small line icon (Lucide paths, ISC), drawn with DOM calls only. */
function icon(name: keyof typeof ICONS | string, size = 16): SVGSVGElement {
  const s = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: String(size), height: String(size), fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  for (const d of ICONS[name] ?? []) { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
}

/** Wallets announced through EIP-6963, the Gully Wallet first; window.ethereum when nothing announces. */
export function discoverWallets(win: Window = window, waitMs = 300): Promise<WalletEntry[]> {
  return new Promise((resolve) => {
    const found = new Map<string, WalletEntry>();
    const on = (ev: Event) => {
      const d = (ev as CustomEvent).detail as { info?: { name?: string; icon?: string; rdns?: string; uuid?: string }; provider?: Eip1193 } | undefined;
      if (!d?.provider || !d.info) return;
      const icon = typeof d.info.icon === 'string' && /^data:image\/(png|svg\+xml|webp|jpeg);/.test(d.info.icon) ? d.info.icon : null;
      found.set(d.info.uuid ?? d.info.rdns ?? String(found.size), { name: String(d.info.name ?? 'Wallet').slice(0, 40), icon, rdns: String(d.info.rdns ?? ''), provider: d.provider });
    };
    win.addEventListener('eip6963:announceProvider', on);
    win.dispatchEvent(new Event('eip6963:requestProvider'));
    setTimeout(() => {
      win.removeEventListener('eip6963:announceProvider', on);
      const list = [...found.values()].sort((a, b) => (a.rdns === GULLY_RDNS ? -1 : b.rdns === GULLY_RDNS ? 1 : 0));
      const eth = (win as unknown as { ethereum?: Eip1193 }).ethereum;
      if (!list.length && eth) list.push({ name: 'Browser wallet', icon: null, rdns: '', provider: eth });
      resolve(list);
    }, waitMs);
  });
}

// On a server (Next.js, Remix SSR) there is no HTMLElement: importing this module must still work there.
const Base: typeof HTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

export class RouterHouseSwapElement extends Base {
  static observedAttributes = ['chain', 'sell', 'buy', 'amount', 'api-key', 'base-url', 'theme', 'accent'];
  /** Extra tokens per chain id, merged with the defaults. */
  tokens: Record<number, TokenInfo[]> = {};
  private root: ShadowRoot;
  private client!: RouterHouse;
  private quote: Quote | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private ac: AbortController | null = null;
  private account: Address | null = null;
  private wallet: WalletEntry | null = null;
  private busy = false;
  private ui!: Record<string, HTMLElement>;
  /** The chains to offer: the API's /v1/chains answer once it arrives, the built-in list until then. */
  private chains: readonly ChainIdentity[] = FALLBACK_CHAINS;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.client = new RouterHouse({ apiKey: this.getAttribute('api-key') ?? undefined, baseUrl: this.getAttribute('base-url') ?? undefined });
    this.render();
    this.ask();
    this.loadChains();
  }
  private loadChains() {
    this.client.getChains().then((c) => {
      const next = c.filter(isEvmChain).filter((x) => x.family === 'evm' && x.status !== 'unavailable');
      const key = (l: readonly ChainIdentity[]) => l.map((x) => `${x.chainId}:${x.name}`).join(',');
      if (!next.length || key(next) === key(this.chains)) return;
      this.chains = next;
      if (this.ui) { this.render(); this.ask(); }
    }).catch(() => { /* keep the built-in list */ });
  }
  disconnectedCallback() { this.ac?.abort(); clearTimeout(this.timer); }
  attributeChangedCallback(name: string) {
    if (!this.ui) return;
    if (name === 'api-key' || name === 'base-url') { this.client = new RouterHouse({ apiKey: this.getAttribute('api-key') ?? undefined, baseUrl: this.getAttribute('base-url') ?? undefined }); this.loadChains(); }
    if (name === 'theme' || name === 'accent') return;
    if (name === 'amount') {
      const i = this.ui.amount as HTMLInputElement;
      const v = this.getAttribute('amount') ?? '';
      if (i.value !== v) i.value = v;
    } else this.render();
    this.ask();
  }

  get chainId(): number {
    const n = Number(this.getAttribute('chain') ?? 8453);
    return this.chains.some((c) => c.chainId === n) ? n : (this.chains.find((c) => c.chainId === 8453) ?? this.chains[0])?.chainId ?? 8453;
  }
  private list(): TokenInfo[] { return [...tokensFor(this.chainId, this.chains), ...(this.tokens[this.chainId] ?? [])]; }
  private pick(attr: 'sell' | 'buy', fallbackIndex: number): TokenInfo {
    const v = this.getAttribute(attr);
    const l = this.list();
    return l.find((t) => v && (t.symbol.toLowerCase() === v.toLowerCase() || t.address.toLowerCase() === v.toLowerCase())) ?? l[fallbackIndex] ?? l[0];
  }

  private render() {
    const sell = this.pick('sell', 0);
    const buy = this.pick('buy', 1);
    // Pickers are buttons that open a list inside the card (a sheet over the card, with a search box): no native
    // <select>, so they look the same in every browser and are easy to hit on a phone.
    const chainSel = el('button', { class: 'pick', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Chain: ${chainName(this.chainId, this.chains)}. Change`,
      onclick: () => this.openSheet('Chain', this.chains.map((c) => ({ key: String(c.chainId), label: c.name, on: c.chainId === this.chainId })), (k) => { this.setAttribute('chain', k); this.removeAttribute('sell'); this.removeAttribute('buy'); }) },
      el('span', {}, chainName(this.chainId, this.chains)), icon('down', 14));
    const tokSel = (which: 'sell' | 'buy', cur: TokenInfo) => el('button', { class: 'pick tok', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `${which === 'sell' ? 'Token you sell' : 'Token you buy'}: ${cur.symbol}. Change`,
      onclick: () => this.openSheet(which === 'sell' ? 'Token you sell' : 'Token you buy', this.list().map((t) => ({ key: t.address, label: t.symbol, sub: /^0x0{40}$/.test(t.address) ? 'native coin' : `${t.address.slice(0, 6)}…${t.address.slice(-4)}`, on: t.address === cur.address })), (k) => this.setAttribute(which, k), true) },
      el('span', {}, cur.symbol), icon('down', 14));
    const amount = el('input', { type: 'text', inputMode: 'decimal', autocomplete: 'off', placeholder: '0.0', 'aria-label': 'Amount you sell', value: this.getAttribute('amount') ?? '',
      oninput: (e: Event) => { this.setAttribute('amount', (e.target as HTMLInputElement).value); } });
    const out = el('div', { class: 'out', 'aria-live': 'polite' }, '0.0');
    const facts = el('div', { class: 'facts' });
    const venues = el('div', { class: 'venues', 'aria-label': 'Venues compared' });
    const msg = el('div', { role: 'status' });
    const go = el('button', { class: 'go', type: 'button', onclick: () => this.onGo() }, 'Connect wallet');
    const wallets = el('div', { class: 'wallets', hidden: true });
    const flip = el('button', { class: 'flip', type: 'button', 'aria-label': 'Swap sell and buy', onclick: () => { this.setAttribute('sell', buy.address); this.setAttribute('buy', sell.address); } }, icon('flip', 16));
    const sheetBox = el('div', { class: 'sheet', hidden: true, role: 'dialog', 'aria-modal': 'true' });
    this.ui = { amount, out, facts, venues, msg, go, wallets, sheet: sheetBox };
    const card = el('div', { class: 'card', part: 'card' },
      el('div', { class: 'top' }, el('div', { class: 'brand' }, 'Swap'), chainSel),
      el('div', { class: 'side' }, el('label', {}, 'You sell'), el('div', { class: 'row' }, amount, tokSel('sell', sell))),
      flip,
      el('div', { class: 'side' }, el('label', {}, 'You get (about)'), el('div', { class: 'row' }, out, tokSel('buy', buy))),
      facts, venues, wallets, go, msg,
      el('div', { class: 'note' }, 'Routed by RouterHouse. Your own wallet signs every step.'),
      el('a', { class: 'docs', href: 'https://docs.routerhouse.xyz/', target: '_blank', rel: 'noopener noreferrer' }, icon('book', 16), el('span', {}, 'RouterHouse docs'), icon('out', 14)),
      sheetBox);
    // A constructed stylesheet works under a strict Content-Security-Policy (no 'unsafe-inline' for styles); a <style>
    // element is the fallback for browsers without adoptedStyleSheets.
    if (sheet()) {
      this.root.adoptedStyleSheets = [sheet()!];
      this.root.replaceChildren(card);
    } else {
      const style = document.createElement('style');
      style.textContent = CSS;
      this.root.replaceChildren(style, card);
    }
    this.updateButton();
  }

  /** A list to pick from, over the card: rows are buttons, Escape or the close button dismisses it. */
  private openSheet(title: string, rows: Array<{ key: string; label: string; sub?: string; on: boolean }>, choose: (key: string) => void, search = false) {
    const box = this.ui.sheet;
    const close = () => { box.hidden = true; box.replaceChildren(); };
    const list = el('div', { class: 'rows' });
    const paint = (f: string) => {
      const hit = rows.filter((r) => !f || r.label.toLowerCase().includes(f) || r.key.toLowerCase() === f);
      list.replaceChildren(...(hit.length ? hit.map((r) => el('button', { type: 'button', class: r.on ? 'on' : '', onclick: () => { close(); if (!r.on) choose(r.key); } },
        el('span', { class: 'dot' }), el('span', { class: 'lb' }, r.label), r.sub ? el('span', { class: 'muted' }, r.sub) : null, r.on ? icon('check', 16) : null)) : [el('div', { class: 'muted none' }, 'Nothing matches.')]));
    };
    const find = search && rows.length > 5 ? el('input', { type: 'search', placeholder: 'Search', 'aria-label': `Search: ${title}`, autocomplete: 'off', oninput: (e: Event) => paint((e.target as HTMLInputElement).value.trim().toLowerCase()) }) : null;
    const x = el('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: close }, icon('x', 16));
    box.setAttribute('aria-label', title);
    box.replaceChildren(el('div', { class: 'sh' }, el('strong', {}, title), x), ...(find ? [find] : []), list);
    box.onkeydown = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    paint('');
    box.hidden = false;
    ((list.querySelector('button.on') ?? list.querySelector('button') ?? x) as HTMLElement).focus();
  }

  private amountRaw(): bigint | null {
    const v = this.getAttribute('amount')?.trim();
    if (!v) return null;
    try { const r = parseUnits(v, this.pick('sell', 0).decimals); return r > 0n ? r : null; } catch { return null; }
  }

  private ask() {
    clearTimeout(this.timer);
    this.ac?.abort();
    this.quote = null;
    this.showQuote();
    const raw = this.amountRaw();
    const sell = this.pick('sell', 0); const buy = this.pick('buy', 1);
    if (!raw || sell.address === buy.address) return;
    this.timer = setTimeout(async () => {
      const ac = new AbortController(); this.ac = ac;
      this.say('Finding a route…', 'muted');
      try {
        const q = await this.client.quote({ chainId: this.chainId, inputToken: sell.address, outputToken: buy.address, amount: raw }, ac.signal);
        if (ac.signal.aborted) return;
        this.quote = q; this.say('', '');
        this.showQuote();
        this.dispatchEvent(new CustomEvent('routerhouse:quote', { detail: q, bubbles: true, composed: true }));
      } catch (e) {
        if (ac.signal.aborted) return;
        this.say(e instanceof RouterHouseError && e.code === 'NO_ROUTE' ? 'No route for this pair and amount.' : (e as Error).message, 'err');
      }
    }, 400);
  }

  private showQuote() {
    const { out, facts, venues } = this.ui;
    const q = this.quote;
    const buy = this.pick('buy', 1);
    out.textContent = q ? formatUnits(q.outAmount, buy.decimals) : '0.0';
    facts.replaceChildren();
    venues.replaceChildren();
    if (q) {
      const row = (a: string, b: string) => el('div', {}, el('span', {}, a), el('span', {}, b));
      facts.append(
        row('At least', `${formatUnits(q.minOutAmount, buy.decimals)} ${buy.symbol}`),
        row('Price protection', bps(q.slippageBps) + (q.slippageMode === 'auto' ? ' (auto)' : '')),
        row('Route', q.venues.find((v) => v.chosen)?.name ?? q.route.venue),
        row('Router fee', q.routerFee.bps === 0 ? 'none (Gully Core pools)' : bps(q.routerFee.bps)),
      );
      // Shown before anything is signed: the fair-price verdict and the safety checks, in the API's own words.
      const fp = q.fairPrice;
      if (fp) facts.append(el('div', { class: 'check ' + (fp.verdict === 'refuse' ? 'bad' : fp.verdict === 'warn' ? 'warn' : 'ok'), 'data-check': 'fair-price' },
        el('strong', {}, fp.verdict === 'ok' ? 'Fair price' : fp.verdict === 'warn' ? 'Price warning' : fp.verdict === 'refuse' ? 'Price refused' : 'No reference price'), ' ', fp.text));
      const sf = q.safety;
      if (sf) {
        facts.append(el('div', { class: 'check ' + (sf.summary === 'risk' ? 'bad' : sf.summary === 'caution' ? 'warn' : 'ok'), 'data-check': 'safety' }, el('strong', {}, 'Checks'), ' ', sf.summaryText));
        for (const r of (sf.risks ?? []).slice(0, 3)) facts.append(el('div', { class: 'check ' + (r.level === 'risk' ? 'bad' : r.level === 'caution' ? 'warn' : 'ok'), 'data-check': 'risk' }, r.text));
      }
      if (q.tradable === false) facts.append(el('div', { class: 'check bad', 'data-check': 'not-tradable' }, el('strong', {}, 'Not tradable'), ' ', q.tradableReason ?? 'No transaction is built for this route.'));
      for (const v of q.venues.slice(0, 4)) {
        venues.append(el('div', { class: 'v' + (v.chosen ? ' on' : '') }, el('span', {}, v.name), el('span', {}, formatUnits(v.outAmount, buy.decimals, 4)), el('span', { class: 'muted' }, v.chosen ? 'route' : v.vsChosenBps === null ? '' : `${(v.vsChosenBps / 100).toFixed(2)}%`)));
      }
    }
    this.updateButton();
  }

  private updateButton() {
    const go = this.ui.go as HTMLButtonElement;
    const blocked = !!this.quote && (this.quote.tradable === false || this.quote.fairPrice?.verdict === 'refuse');
    go.textContent = this.busy ? 'Waiting for your wallet…' : !this.account ? 'Connect wallet' : !this.quote ? 'Enter an amount' : blocked ? 'Not tradable' : `Swap on ${chainName(this.chainId, this.chains)}`;
    go.disabled = this.busy || (!!this.account && (!this.quote || blocked));
  }

  private say(text: string, cls: string) { this.ui.msg.className = cls; this.ui.msg.textContent = text; }

  private async onGo() {
    if (!this.account) return this.chooseWallet();
    if (!this.quote || !this.wallet) return;
    if (this.quote.tradable === false || this.quote.fairPrice?.verdict === 'refuse') return;
    const sell = this.pick('sell', 0); const buy = this.pick('buy', 1);
    const raw = this.amountRaw(); if (!raw) return;
    this.busy = true; this.updateButton();
    try {
      const { hash } = await executeOrder(this.client, eip1193Sender(this.wallet.provider), { chainId: this.chainId, inputToken: sell.address, outputToken: buy.address, amount: raw, taker: this.account }, {
        onStep: (s) => this.say(s.kind === 'approval' ? 'Approve in your wallet (one time for this token)…' : 'Confirm the swap in your wallet…', 'muted'),
        onSent: (s) => { if (s.kind === 'approval') this.say('Approval sent; waiting for it…', 'muted'); },
      });
      this.say('Swap sent. Waiting for the chain…', 'muted');
      this.dispatchEvent(new CustomEvent('routerhouse:sent', { detail: { hash, chainId: this.chainId }, bubbles: true, composed: true }));
      const st = await this.client.waitForStatus(hash, this.chainId);
      this.say(st.status === 'success' ? 'Swap done.' : 'The swap reverted on chain.', st.status === 'success' ? 'ok' : 'err');
    } catch (e) {
      const m = (e as { code?: number }).code === 4001 ? 'You declined in your wallet.' : (e as Error).message;
      this.say(m, 'err');
      this.dispatchEvent(new CustomEvent('routerhouse:error', { detail: e, bubbles: true, composed: true }));
    } finally {
      this.busy = false; this.updateButton(); this.ask();
    }
  }

  private async chooseWallet() {
    const box = this.ui.wallets;
    const list = await discoverWallets(window);
    box.replaceChildren();
    if (!list.length) { this.say('No wallet found in this browser.', 'err'); return; }
    for (const w of list) {
      box.append(el('button', { type: 'button', onclick: async () => {
        try {
          const acc = (await w.provider.request({ method: 'eth_requestAccounts' })) as string[];
          if (!acc?.[0]) throw new Error('The wallet gave no account');
          this.account = acc[0] as Address; this.wallet = w; box.hidden = true; this.say('', ''); this.updateButton();
        } catch (e) { this.say((e as { code?: number }).code === 4001 ? 'You declined in your wallet.' : (e as Error).message, 'err'); }
      } }, w.icon ? el('img', { src: w.icon, alt: '' }) : null, w.rdns === GULLY_RDNS ? 'Gully Wallet' : w.name));
    }
    box.hidden = false;
  }
}

export function defineRouterHouseSwap(tag = 'routerhouse-swap') {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, RouterHouseSwapElement);
}
