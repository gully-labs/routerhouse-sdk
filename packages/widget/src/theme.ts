// RouterHouse Kit theme tokens (growth plan 2026-12-09, phase b). One token set for every RouterHouse component: the
// swap widget today, the token picker / chain picker / route viewer / order status parts as they ship. A theme is a
// plain object of --rh-* colours plus radius and font; `themeStyle()` turns it into the style text for the element,
// `checkTheme()` refuses a theme whose text would be unreadable (WCAG AA 4.5:1 for body text, 3:1 for the accent
// button label), and `snippet()` prints the HTML and React code a developer pastes. The dashboard's theme builder
// uses these three functions, so what the builder shows is exactly what the snippet renders.

export type ThemeTokens = {
  bg: string; surface: string; surface2: string; line: string; line2: string;
  ink: string; ink2: string; muted: string; accent: string; onAccent: string; accentText: string;
  up: string; down: string; warn: string;
  radius: number; // px, 0-24, on the 4 px grid
  font?: string;  // CSS font-family list; default Geist, system-ui
};

export const TOKEN_VARS: Record<Exclude<keyof ThemeTokens, 'radius' | 'font'>, string> = {
  bg: '--rh-bg', surface: '--rh-surface', surface2: '--rh-surface-2', line: '--rh-line', line2: '--rh-line-2',
  ink: '--rh-ink', ink2: '--rh-ink-2', muted: '--rh-muted', accent: '--rh-accent', onAccent: '--rh-on-accent',
  accentText: '--rh-accent-text', up: '--rh-up', down: '--rh-down', warn: '--rh-warn',
};

// Presets. "dark" and "light" equal the values in styles.ts (the kit tokens); the others are starting points.
export const PRESETS: Record<string, ThemeTokens> = {
  dark: { bg: '#0F0E0B', surface: '#181611', surface2: '#211E17', line: '#332F25', line2: '#48422F', ink: '#FEF4E3', ink2: '#E6DAC3', muted: '#B5AA94', accent: '#FD7716', onAccent: '#0F0E0B', accentText: '#FF8A3D', up: '#5BC26A', down: '#FF5C73', warn: '#F5B547', radius: 12 },
  light: { bg: '#FBF5E9', surface: '#FFFDF8', surface2: '#F4EAD6', line: '#E2D5BC', line2: '#CDBD9E', ink: '#0F0E0B', ink2: '#3B372D', muted: '#645C4E', accent: '#FD7716', onAccent: '#0F0E0B', accentText: '#A63F00', up: '#296D2D', down: '#C81E3A', warn: '#8F5B00', radius: 12 },
  midnight: { bg: '#0B0D14', surface: '#121624', surface2: '#1A2033', line: '#2A3150', line2: '#3B4468', ink: '#EEF1FF', ink2: '#C9CFEA', muted: '#9AA3C7', accent: '#7C9BFF', onAccent: '#0B0D14', accentText: '#9DB3FF', up: '#5BC26A', down: '#FF6B80', warn: '#F5B547', radius: 16 },
  mono: { bg: '#0A0A0A', surface: '#141414', surface2: '#1E1E1E', line: '#2E2E2E', line2: '#444444', ink: '#F5F5F5', ink2: '#D4D4D4', muted: '#A3A3A3', accent: '#F5F5F5', onAccent: '#0A0A0A', accentText: '#FFFFFF', up: '#6CCB78', down: '#FF6B6B', warn: '#E6B450', radius: 8 },
  paper: { bg: '#FFFFFF', surface: '#FFFFFF', surface2: '#F4F4F2', line: '#E4E4E0', line2: '#CFCFC8', ink: '#111111', ink2: '#333333', muted: '#5F5F5A', accent: '#111111', onAccent: '#FFFFFF', accentText: '#111111', up: '#21733A', down: '#B4232F', warn: '#8A5A00', radius: 4 },
  lime: { bg: '#0F0E0B', surface: '#181611', surface2: '#211E17', line: '#332F25', line2: '#48422F', ink: '#FEF4E3', ink2: '#E6DAC3', muted: '#B5AA94', accent: '#C6F432', onAccent: '#0F0E0B', accentText: '#C6F432', up: '#5BC26A', down: '#FF5C73', warn: '#F5B547', radius: 12 },
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export type ThemeProblem = { token: string; message: string };

/** Problems that make a theme unreadable or malformed; [] = fine. */
export function checkTheme(t: ThemeTokens): ThemeProblem[] {
  const out: ThemeProblem[] = [];
  for (const k of Object.keys(TOKEN_VARS) as (keyof typeof TOKEN_VARS)[]) if (!HEX.test(String(t[k]))) out.push({ token: k, message: `${k} must be a #RRGGBB colour` });
  if (!Number.isInteger(t.radius) || t.radius < 0 || t.radius > 24 || t.radius % 4 !== 0) out.push({ token: 'radius', message: 'radius must be 0, 4, 8, 12, 16, 20 or 24 px' });
  if (t.font !== undefined && !/^[\w\s"',.-]{1,120}$/.test(t.font)) out.push({ token: 'font', message: 'font must be a plain font-family list' });
  if (out.length) return out;
  const pairs: [keyof ThemeTokens, keyof ThemeTokens, number, string][] = [
    ['ink', 'surface', 4.5, 'body text on cards'], ['ink', 'surface2', 4.5, 'text in inputs'], ['ink2', 'surface', 4.5, 'secondary text'],
    ['muted', 'surface', 4.5, 'labels and notes'], ['muted', 'surface2', 4.5, 'input labels'], ['accentText', 'surface', 4.5, 'links'],
    ['onAccent', 'accent', 4.5, 'the swap button label'], ['down', 'surface', 3, 'error text'], ['up', 'surface', 3, 'success text'],
  ];
  for (const [fg, bg, min, what] of pairs) {
    const r = contrast(String(t[fg]), String(t[bg]));
    if (r < min) out.push({ token: String(fg), message: `${what}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1` });
  }
  return out;
}

/** Style text for the element (`style="..."`); throws on a theme that fails checkTheme. */
export function themeStyle(t: ThemeTokens): string {
  const bad = checkTheme(t);
  if (bad.length) throw new Error(`theme refused: ${bad.map((p) => p.message).join('; ')}`);
  const parts = (Object.keys(TOKEN_VARS) as (keyof typeof TOKEN_VARS)[]).map((k) => `${TOKEN_VARS[k]}: ${t[k]}`);
  parts.push(`--rh-r: ${t.radius}px`);
  if (t.font) parts.push(`--rh-text: ${t.font}`);
  const scheme = lum(t.surface) > 0.4 ? 'light' : 'dark';
  parts.push(`color-scheme: ${scheme}`);
  return parts.join('; ');
}

export type SnippetOptions = { chain?: number; sell?: string; buy?: string; amount?: string; apiKey?: string };

/** The code a developer pastes: one script tag + element, and the React equivalent. */
export function snippet(t: ThemeTokens, o: SnippetOptions = {}): { html: string; react: string } {
  const style = themeStyle(t);
  const attrs = [['chain', o.chain], ['sell', o.sell], ['buy', o.buy], ['amount', o.amount], ['api-key', o.apiKey]]
    .filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => ` ${k}="${String(v).replace(/["<>&]/g, '')}"`).join('');
  const html = `<script src="https://unpkg.com/@routerhouse/widget/dist/routerhouse-widget.js" defer></script>\n<routerhouse-swap${attrs} style="${style}"></routerhouse-swap>`;
  const styleObj = style.split('; ').map((p) => { const i = p.indexOf(': '); return `    '${p.slice(0, i)}': '${p.slice(i + 2).replace(/'/g, '"')}',`; }).join('\n');
  const q = (v?: string) => (v ? `"${v.replace(/["{}<>]/g, '')}"` : undefined);
  const props = [['chain', o.chain !== undefined ? `{${Number(o.chain)}}` : undefined], ['sell', q(o.sell)], ['buy', q(o.buy)], ['amount', q(o.amount)], ['apiKey', q(o.apiKey)]]
    .filter(([, v]) => v).map(([k, v]) => ` ${k}=${v}`).join('');
  const react = `import { RouterHouseSwap } from '@routerhouse/widget/react';\n\nexport function Swap() {\n  return <RouterHouseSwap${props} style={{\n${styleObj}\n  }} />;\n}`;
  return { html, react };
}
