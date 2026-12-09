// Kit tokens for every component's shadow root, built from the theme presets so the Kit and the swap widget share one
// token set (theme.ts PRESETS.dark / PRESETS.light). Override any --rh-* property on the element, or apply
// themeStyle(preset) as its style, to theme it.
import { PRESETS, TOKEN_VARS, type ThemeTokens } from '../theme.js';

const vars = (t: ThemeTokens) => (Object.keys(TOKEN_VARS) as (keyof typeof TOKEN_VARS)[]).map((k) => `${TOKEN_VARS[k]}: ${t[k]};`).join(' ');

let cached: string | null = null;
export function kitCss(): string {
  if (cached) return cached;
  cached = `
:host { all: initial; display: block; font-family: var(--rh-text, "Geist", system-ui, -apple-system, "Segoe UI", sans-serif);
  --rh-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; ${vars(PRESETS.dark)} --rh-r: ${PRESETS.dark.radius}px; color-scheme: dark; }
:host([theme="light"]) { ${vars(PRESETS.light)} color-scheme: light; }
:host([accent="lime"]) { --rh-accent: #C6F432; }
:host([accent="rail"]) { --rh-accent: #7C9BFF; }
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.box { background: var(--rh-surface); color: var(--rh-ink); border: 1px solid var(--rh-line); border-radius: calc(var(--rh-r) + 4px); padding: 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; font-size: 14px; line-height: 20px; }
.title { font-weight: 600; font-size: 14px; line-height: 20px; }
.muted { color: var(--rh-muted); }
.mono { font-family: var(--rh-mono); }
input, button { font: inherit; color: inherit; }
button { cursor: pointer; }
button[disabled] { cursor: default; }
.item { display: flex; align-items: center; gap: 8px; min-height: 44px; width: 100%; padding: 0 12px; border-radius: var(--rh-r); border: 1px solid var(--rh-line); background: var(--rh-surface-2); text-align: left; }
.item[aria-pressed="true"], .item[aria-selected="true"] { border-color: var(--rh-accent-text); }
.item[disabled] { color: var(--rh-muted); border-style: dashed; }
.item .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chip { display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--rh-line-2); color: var(--rh-ink-2); background: var(--rh-surface); font-size: 12px; line-height: 16px; white-space: nowrap; }
.chip.warn { border-color: var(--rh-warn); }
.chip.bad { border-color: var(--rh-down); }
.check { display: block; font-size: 12px; line-height: 16px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--rh-line); color: var(--rh-ink-2); }
.check strong { font-weight: 600; margin-right: 4px; color: var(--rh-ink); }
.check.warn { border-color: var(--rh-warn); }
.check.bad { border-color: var(--rh-down); }
.logo, .glyph { flex: none; border-radius: 50%; color: var(--rh-muted); }
a { color: var(--rh-accent-text); }
.box a { display: inline-flex; align-items: center; min-height: 44px; }
:focus-visible { outline: 2px solid var(--rh-accent-text); outline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) { .item { transition: border-color 120ms; } }
`;
  return cached;
}
