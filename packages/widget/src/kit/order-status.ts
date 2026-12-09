// <routerhouse-order-status tx="0x…" chain="8453">: a three-step tracker (Sent, Confirmed, Done or Failed) that polls
// GET /v1/status/:tx and stops at a final state (done, failed) or after `timeout` ms. Fires `routerhouse:status` on
// every step change, then `routerhouse:done` or `routerhouse:failed` (detail = the TxStatus answer). Add the `toast`
// attribute for a built-in one-line toast; otherwise listen to the events and show your own.
import { RouterHouse, RouterHouseError, type Hex, type TxStatus } from '@routerhouse/sdk';
import { Base, el, emit, paint } from './dom.js';
import { statusStep, type Step } from './logic.js';
import { safeIconUrl } from '../token-icons.js';

const CSS = `
.steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; list-style: none; margin: 0; padding: 0; }
.st { display: grid; justify-items: center; gap: 4px; font-size: 12px; line-height: 16px; color: var(--rh-muted); text-align: center; }
.dot { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--rh-line-2); background: var(--rh-surface-2); }
.st.done { color: var(--rh-ink); }
.st.done .dot { border-color: var(--rh-up); background: var(--rh-up); }
.st.now { color: var(--rh-ink); }
.st.now .dot { border-color: var(--rh-accent-text); }
.st.fail { color: var(--rh-ink); }
.st.fail .dot { border-color: var(--rh-down); background: var(--rh-down); }
.msg { font-size: 13px; line-height: 18px; color: var(--rh-ink-2); }
.toast { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); max-width: min(92vw, 420px); padding: 10px 14px; border-radius: var(--rh-r); background: var(--rh-surface); color: var(--rh-ink); border: 1px solid var(--rh-line-2); font-size: 13px; line-height: 18px; z-index: 2147483000; }
.toast.ok { border-color: var(--rh-up); } .toast.bad { border-color: var(--rh-down); }
@media (prefers-reduced-motion: no-preference) { .st.now .dot { animation: rhpulse 1.4s ease-in-out infinite; } }
@keyframes rhpulse { 50% { opacity: .45; } }
`;

const TEXT: Record<Step, string> = {
  sent: 'Sent. Waiting for the chain to include it…',
  confirmed: 'Included in a block. Waiting for confirmation…',
  done: 'Done.',
  failed: 'The transaction reverted on chain. Nothing was swapped; only the network fee was spent.',
};

export class RouterHouseOrderStatusElement extends Base {
  static observedAttributes = ['tx', 'chain', 'api-key', 'base-url', 'done-after', 'theme', 'accent'];
  private root!: ShadowRoot;
  private ac: AbortController | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private step: Step | null = null;
  private last: TxStatus | null = null;
  private ui: { steps: HTMLElement; msg: HTMLElement; link: HTMLElement; toast: HTMLElement } | null = null;
  /** Inject a client (tests, or an app that already has one). */
  client: RouterHouse | null = null;

  constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); }

  /** The last /v1/status answer, or null. */
  get status(): TxStatus | null { return this.last; }
  /** true while polling. */
  get polling(): boolean { return !!this.ac && !this.ac.signal.aborted; }

  connectedCallback() {
    const steps = el('ol', { class: 'steps', 'aria-label': 'Order progress' });
    const msg = el('div', { class: 'msg', role: 'status', 'aria-live': 'polite' });
    const link = el('div', {});
    const toast = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
    this.ui = { steps, msg, link, toast };
    paint(this.root, CSS, el('div', { class: 'box', part: 'box' }, steps, msg, link), toast);
    this.start();
  }
  disconnectedCallback() { this.stop(); }
  attributeChangedCallback(name: string) {
    if (!this.ui || name === 'theme' || name === 'accent') return;
    if (name === 'api-key' || name === 'base-url') this.client = null;
    if (name === 'tx' || name === 'chain' || name === 'api-key' || name === 'base-url') this.start();
  }

  /** Stop polling (also done automatically at a final state, on timeout and on removal). */
  stop() { this.ac?.abort(); clearTimeout(this.timer); }

  private start() {
    this.stop();
    this.step = null; this.last = null;
    const tx = (this.getAttribute('tx') ?? '').trim();
    const chainId = Number(this.getAttribute('chain'));
    this.draw();
    if (!/^0x[0-9a-fA-F]{64}$/.test(tx) || !Number.isInteger(chainId) || chainId <= 0) { this.ui!.msg.textContent = 'Waiting for a transaction.'; return; }
    const ac = new AbortController(); this.ac = ac;
    const client = this.client ?? new RouterHouse({ apiKey: this.getAttribute('api-key') ?? undefined, baseUrl: this.getAttribute('base-url') ?? undefined });
    const interval = Math.max(500, Number(this.getAttribute('interval') ?? 2000) || 2000);
    const end = Date.now() + Math.max(5000, Number(this.getAttribute('timeout') ?? 180000) || 180000);
    const doneAfter = Number(this.getAttribute('done-after') ?? 1) || 1;
    this.set('sent', null);
    const tick = async () => {
      if (ac.signal.aborted) return;
      let s: TxStatus | null = null;
      try { s = await client.status(tx as Hex, chainId, ac.signal); }
      catch (e) { if (ac.signal.aborted) return; if (!(e instanceof RouterHouseError && e.retryable)) { this.ui!.msg.textContent = (e as Error).message; } }
      if (ac.signal.aborted) return;
      if (s) {
        this.last = s;
        const r = statusStep(s, doneAfter);
        this.set(r.step, s);
        if (r.terminal) { ac.abort(); return; }
      }
      if (Date.now() > end) { ac.abort(); this.ui!.msg.textContent = 'Still not confirmed. It may take longer; check the explorer.'; emit(this, 'routerhouse:status-timeout', { tx, chainId }); return; }
      this.timer = setTimeout(tick, interval);
    };
    tick();
  }

  private set(step: Step, s: TxStatus | null) {
    if (step === this.step) return;
    this.step = step;
    this.draw();
    this.ui!.msg.textContent = TEXT[step];
    const url = safeIconUrl(s?.explorerUrl ?? null); // same rule: https only
    this.ui!.link.replaceChildren(url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, 'View on the explorer') : '');
    const detail = { step, tx: this.getAttribute('tx'), chainId: Number(this.getAttribute('chain')), status: s };
    emit(this, 'routerhouse:status', detail);
    if (step === 'done') emit(this, 'routerhouse:done', detail);
    if (step === 'failed') emit(this, 'routerhouse:failed', detail);
    if (this.hasAttribute('toast') && (step === 'done' || step === 'failed')) this.toast(step === 'done' ? 'Swap done.' : 'The swap reverted on chain.', step === 'done' ? 'ok' : 'bad');
  }

  private toast(text: string, cls: string) {
    const t = this.ui!.toast;
    t.className = 'toast ' + cls; t.textContent = text; t.hidden = false;
    setTimeout(() => { t.hidden = true; }, 5000);
  }

  private draw() {
    const order: Step[] = ['sent', 'confirmed', 'done'];
    const at = this.step === null ? -1 : this.step === 'failed' ? 1 : order.indexOf(this.step);
    const labels = ['Sent', 'Confirmed', this.step === 'failed' ? 'Failed' : 'Done'];
    this.ui!.steps.replaceChildren(...labels.map((l, i) => {
      let cls = 'st';
      if (this.step === 'failed') cls += i < 2 ? ' done' : ' fail';
      else if (i < at || (i === at && this.step === 'done')) cls += ' done';
      else if (i === at) cls += ' now';
      return el('li', { class: cls, 'data-step': i === 2 && this.step === 'failed' ? 'failed' : order[i], 'aria-current': i === at ? 'step' : undefined }, el('span', { class: 'dot', 'aria-hidden': 'true' }), el('span', {}, l));
    }));
  }
}
