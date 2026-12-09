// DOM helpers shared by the Kit components. No innerHTML anywhere: every node is created and every text is set with
// textContent, so nothing from the network can become markup.
import { kitCss } from './base-css.js';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string | null | undefined | false>): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
    else if (k in e && k !== 'list' && k !== 'role') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}

const SVGNS = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number> = {}, ...kids: Array<Node | string>): SVGElement {
  const e = document.createElementNS(SVGNS, tag) as SVGElement;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  for (const c of kids) e.append(c);
  return e;
}

/** Neutral, letterless logo placeholder: a ring with a dot. Same for every unknown token, venue or chain. */
export function glyph(size = 24): SVGElement {
  return svg('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'glyph' },
    svg('circle', { cx: 12, cy: 12, r: 10.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5 }),
    svg('circle', { cx: 12, cy: 12, r: 3, fill: 'currentColor' }));
}

/** A logo <img> when a safe URL exists, else the glyph; a broken image falls back to the glyph too. */
export function logo(url: string | null, size = 24): Element {
  if (!url) return glyph(size);
  const img = el('img', { src: url, alt: '', width: size, height: size, class: 'logo', decoding: 'async', loading: 'lazy', referrerPolicy: 'no-referrer' });
  img.addEventListener('error', () => img.replaceWith(glyph(size)), { once: true });
  return img;
}

const sheets = new Map<string, CSSStyleSheet | null>();
/** Put the Kit tokens + the component's CSS in its shadow root (constructed sheet: works under a strict CSP). */
export function paint(root: ShadowRoot, css: string, ...nodes: Node[]) {
  const full = kitCss() + css;
  let s = sheets.get(css);
  if (s === undefined) {
    try { s = new CSSStyleSheet(); s.replaceSync(full); if (!('adoptedStyleSheets' in Document.prototype)) s = null; } catch { s = null; }
    sheets.set(css, s);
  }
  if (s) { root.adoptedStyleSheets = [s]; root.replaceChildren(...nodes); }
  else { const st = document.createElement('style'); st.textContent = full; root.replaceChildren(st, ...nodes); }
}

// On a server (Next.js, Remix SSR) there is no HTMLElement: importing must still work there.
export const Base: typeof HTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

export function emit(node: HTMLElement, name: string, detail: unknown) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
}
