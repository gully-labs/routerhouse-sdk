import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRESETS, checkTheme, themeStyle, snippet, contrast } from '../dist/theme.js';

test('every preset passes the readability check', () => {
  for (const [name, t] of Object.entries(PRESETS)) assert.deepEqual(checkTheme(t), [], name);
});

test('dark and light presets equal the shipped widget tokens', () => {
  const css = readFileSync(new URL('../src/styles.ts', import.meta.url), 'utf8');
  for (const v of [PRESETS.dark.surface, PRESETS.dark.accent, PRESETS.light.surface, PRESETS.light.accentText]) assert.ok(css.includes(v), v);
});

test('unreadable or malformed themes are refused with plain reasons', () => {
  const t = { ...PRESETS.dark, muted: '#2a2a2a' };
  assert.ok(checkTheme(t).some((p) => /labels/.test(p.message)));
  assert.ok(checkTheme({ ...PRESETS.dark, onAccent: '#FD7716' }).some((p) => /swap button/.test(p.message)));
  assert.ok(checkTheme({ ...PRESETS.dark, radius: 10 }).some((p) => p.token === 'radius'));
  assert.ok(checkTheme({ ...PRESETS.dark, accent: 'red' }).some((p) => p.token === 'accent'));
  assert.ok(checkTheme({ ...PRESETS.dark, font: 'x; } body { display:none' }).some((p) => p.token === 'font'));
  assert.throws(() => themeStyle({ ...PRESETS.dark, muted: '#2a2a2a' }), /theme refused/);
});

test('style text and snippets carry every token; quotes cannot break out of attributes', () => {
  const s = themeStyle(PRESETS.midnight);
  assert.match(s, /--rh-accent: #7C9BFF/); assert.match(s, /--rh-r: 16px/); assert.match(s, /color-scheme: dark/);
  assert.match(themeStyle(PRESETS.paper), /color-scheme: light/);
  const { html, react } = snippet(PRESETS.dark, { chain: 8453, sell: 'ETH"><script>', amount: '0.1' });
  assert.ok(!html.includes('"><script>'));
  assert.match(html, /<routerhouse-swap chain="8453"/);
  assert.match(react, /RouterHouseSwap chain=\{8453\}/);
  assert.match(react, /'--rh-bg': '#0F0E0B'/);
});

test('contrast maths matches WCAG reference values', () => {
  assert.equal(contrast('#000000', '#FFFFFF').toFixed(1), '21.0');
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), '4.48');
});
