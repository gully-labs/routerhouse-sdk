// The RouterHouse kit tokens (design/routerhouse-brand-2026-12-08/kit/tokens.css, PROPOSAL until the owner approves the
// kit), scoped to the widget's shadow root. Override any --rh-* custom property on the element to theme it.
export const CSS = `
:host { all: initial; display: block; max-width: 400px; font-family: var(--rh-text, "Geist", system-ui, -apple-system, "Segoe UI", sans-serif);
  --rh-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --rh-bg: #0F0E0B; --rh-surface: #181611; --rh-surface-2: #211E17; --rh-line: #332F25; --rh-line-2: #48422F;
  --rh-ink: #FEF4E3; --rh-ink-2: #E6DAC3; --rh-muted: #B5AA94; --rh-accent: #FD7716; --rh-on-accent: #0F0E0B; --rh-accent-text: #FF8A3D;
  --rh-up: #5BC26A; --rh-down: #FF5C73; --rh-warn: #F5B547; --rh-r: 12px; color-scheme: dark; }
:host([theme="light"]) { --rh-bg: #FBF5E9; --rh-surface: #FFFDF8; --rh-surface-2: #F4EAD6; --rh-line: #E2D5BC; --rh-line-2: #CDBD9E;
  --rh-ink: #0F0E0B; --rh-ink-2: #3B372D; --rh-muted: #645C4E; --rh-accent-text: #A63F00; --rh-up: #296D2D; --rh-down: #C81E3A; --rh-warn: #8F5B00; color-scheme: light; }
:host([accent="lime"]) { --rh-accent: #C6F432; }
:host([accent="rail"]) { --rh-accent: #7C9BFF; }
* { box-sizing: border-box; }
.card { background: var(--rh-surface); color: var(--rh-ink); border: 1px solid var(--rh-line); border-radius: 16px; padding: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; font-size: 14px; line-height: 20px; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 32px; }
.brand { font-weight: 600; font-size: 14px; letter-spacing: -.01em; }
.brand small { color: var(--rh-muted); font-weight: 400; }
select, input, button { font: inherit; color: inherit; }
select { background: var(--rh-surface-2); border: 1px solid var(--rh-line); border-radius: 8px; height: 32px; padding: 0 8px; min-width: 0; max-width: 100%; }
.top select { flex: 0 1 auto; }
.side { background: var(--rh-surface-2); border: 1px solid var(--rh-line); border-radius: var(--rh-r); padding: 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
.side label { color: var(--rh-muted); font-size: 12px; line-height: 16px; }
.row { display: flex; align-items: center; gap: 8px; min-height: 40px; }
.row input { flex: 1; min-width: 0; background: transparent; border: 0; outline: none; font-family: var(--rh-mono); font-size: 24px; line-height: 32px; height: 40px; padding: 0; }
.row .out { flex: 1; min-width: 0; font-family: var(--rh-mono); font-size: 24px; line-height: 32px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row select { flex: none; height: 40px; min-width: 96px; }
.flip { justify-self: center; width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--rh-line); background: var(--rh-surface); cursor: pointer; margin: -8px 0; }
.facts { display: grid; gap: 4px; font-size: 12px; line-height: 16px; color: var(--rh-ink-2); }
.facts div { display: flex; justify-content: space-between; gap: 8px; }
.facts span:last-child { font-family: var(--rh-mono); text-align: right; }
.venues { display: grid; gap: 2px; font-size: 12px; line-height: 16px; }
.venues .v { display: grid; grid-template-columns: 1fr auto auto; gap: 8px; padding: 4px 8px; border-radius: 8px; }
.venues .v.on { background: var(--rh-surface-2); }
.venues .v span:nth-child(2), .venues .v span:nth-child(3) { font-family: var(--rh-mono); }
.muted { color: var(--rh-muted); }
.note { font-size: 12px; line-height: 16px; color: var(--rh-muted); }
.err { font-size: 13px; color: var(--rh-down); min-height: 0; }
.ok { font-size: 13px; color: var(--rh-up); }
.go { height: 44px; border-radius: 12px; border: 0; background: var(--rh-accent); color: var(--rh-on-accent); font-weight: 600; cursor: pointer; }
.go[disabled] { opacity: .5; cursor: default; }
.wallets { display: grid; gap: 8px; }
.wallets button { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--rh-line); background: var(--rh-surface-2); cursor: pointer; text-align: left; }
.wallets img { width: 24px; height: 24px; border-radius: 6px; }
a { color: var(--rh-accent-text); }
:focus-visible { outline: 2px solid var(--rh-accent-text); outline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) { .go { transition: filter 120ms; } .go:not([disabled]):hover { filter: brightness(1.08); } }

.facts .check { display: block; font-size: 12px; line-height: 16px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--rh-line); color: var(--rh-ink-2); }
.facts .check strong { font-weight: 600; margin-right: 4px; }
.facts .check.ok { color: var(--rh-ink-2); }
.facts .check.warn { border-color: var(--rh-warn); }
.facts .check.bad { border-color: var(--rh-down); }
`;
