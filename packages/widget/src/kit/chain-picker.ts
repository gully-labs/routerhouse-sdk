// <routerhouse-chain-picker>: the chains RouterHouse serves, read from GET /v1/chains (the SDK's built-in list when the
// API cannot be reached). Test networks are never listed. A chain the API lists but does not serve shows
// "Swaps open soon" and cannot be picked. Fires `routerhouse:chain-select` with { chainId, name }.
import { RouterHouse, isEvmChain, type Chain } from '@routerhouse/sdk';
import { Base, el, emit, logo, paint } from './dom.js';
import { chainRows, type ChainRow } from './logic.js';
import { chainIconUrl } from '../token-icons.js';

const CSS = `
.list { display: grid; gap: 4px; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }
.note { font-size: 12px; color: var(--rh-muted); }
.status { font-size: 12px; color: var(--rh-muted); min-height: 0; }
`;

export class RouterHouseChainPickerElement extends Base {
  static observedAttributes = ['selected', 'api-key', 'base-url', 'theme', 'accent'];
  private root!: ShadowRoot;
  private rows: ChainRow[] = [];
  private listEl: HTMLElement | null = null;
  private ac: AbortController | null = null;
  /** Inject a client (tests, or an app that already has one). */
  client: RouterHouse | null = null;

  constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); }

  connectedCallback() {
    this.listEl = el('div', { class: 'list', role: 'radiogroup', 'aria-label': 'Chain' });
    paint(this.root, CSS, el('div', { class: 'box', part: 'box' }, this.listEl));
    this.load();
  }
  disconnectedCallback() { this.ac?.abort(); }
  attributeChangedCallback(name: string) {
    if (!this.listEl) return;
    if (name === 'api-key' || name === 'base-url') { this.client = null; this.load(); }
    else if (name === 'selected') this.renderList();
  }

  /** The chains as last read (filtered, test networks dropped). */
  get chains(): ChainRow[] { return this.rows; }

  private load() {
    this.ac?.abort(); const ac = new AbortController(); this.ac = ac;
    const c = this.client ?? new RouterHouse({ apiKey: this.getAttribute('api-key') ?? undefined, baseUrl: this.getAttribute('base-url') ?? undefined });
    c.getChains({ signal: ac.signal }).then((list: Chain[]) => {
      if (ac.signal.aborted) return;
      this.rows = chainRows(list.filter(isEvmChain).filter((x) => x.family === 'evm'));
      this.renderList();
      emit(this, 'routerhouse:chains', { chains: this.rows });
    }).catch(() => { /* aborted */ });
  }

  private renderList() {
    const list = this.listEl; if (!list) return;
    const sel = Number(this.getAttribute('selected') ?? 0);
    list.replaceChildren(...this.rows.map((r) => el('button', { type: 'button', class: 'item', role: 'radio', 'aria-checked': String(r.chainId === sel), 'aria-pressed': String(r.chainId === sel),
      disabled: !r.live, 'data-chain': String(r.chainId),
      onclick: () => { if (!r.live) return; this.setAttribute('selected', String(r.chainId)); emit(this, 'routerhouse:chain-select', { chainId: r.chainId, name: r.name }); } },
      logo(chainIconUrl(r.chainId)),
      el('span', { class: 'grow' }, r.name),
      r.note ? el('span', { class: 'note' }, r.note) : null)));
  }
}
