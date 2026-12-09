// <routerhouse-fee bps="25" chain="8453" amount-usd="1000">: integrator fee preview. Integrator fees need FillRouter
// v2, which is live on NO chain today, so by default this shows "Integrator fees: coming". Only when `v2-chains`
// names the chain (comma list of chain ids where v2 is live) does it preview the fee. It never says a fee can be
// charged today.
import { chainName } from '@routerhouse/sdk';
import { Base, el, paint } from './dom.js';
import { feeState, parseChainList } from './logic.js';

const CSS = `
.line { font-size: 13px; line-height: 18px; color: var(--rh-ink-2); }
.big { font-family: var(--rh-mono); font-size: 20px; line-height: 28px; }
`;

export class RouterHouseFeeElement extends Base {
  static observedAttributes = ['bps', 'chain', 'amount-usd', 'v2-chains', 'theme', 'accent'];
  private root!: ShadowRoot;
  private ready = false;
  constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); }
  connectedCallback() { this.ready = true; this.render(); }
  attributeChangedCallback(name: string) { if (this.ready && name !== 'theme' && name !== 'accent') this.render(); }

  /** The current decision ("coming", "invalid" or "preview"), same rule as feeState(). */
  get state() {
    const b = this.getAttribute('bps');
    const a = this.getAttribute('amount-usd');
    return feeState(b === null || b.trim() === '' ? null : Number(b), Number(this.getAttribute('chain') ?? 8453), parseChainList(this.getAttribute('v2-chains')), a === null ? null : Number(a));
  }

  private render() {
    const s = this.state;
    const chainId = Number(this.getAttribute('chain') ?? 8453);
    const kids: Node[] = [el('div', { class: 'title' }, s.state === 'coming' ? 'Integrator fees: coming' : 'Integrator fee preview')];
    if (s.state === 'coming') kids.push(el('div', { class: 'line', 'data-fee': 'coming' }, 'Integrator fees need the next fill router (v2), which is not live yet. Until then no integrator fee is added to a swap.'));
    else if (s.state === 'invalid') kids.push(el('div', { class: 'check bad', 'data-fee': 'invalid' }, s.reason));
    else {
      kids.push(el('div', { class: 'big', 'data-fee': 'preview' }, `${(s.bps / 100).toFixed(2)}%`));
      kids.push(el('div', { class: 'line' }, s.feeUsd === null ? `On ${chainName(chainId)}, this is the share of each swap that would go to you.` : `On a $${Number(this.getAttribute('amount-usd')).toLocaleString('en-US')} swap on ${chainName(chainId)}: about $${s.feeUsd.toFixed(2)} to you.`));
      kids.push(el('div', { class: 'line muted' }, 'Preview only. Shown to the user before they sign.'));
    }
    paint(this.root, CSS, el('div', { class: 'box', part: 'box' }, ...kids));
  }
}
