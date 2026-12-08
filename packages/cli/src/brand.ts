// RouterHouse terminal brand. Colours are the RouterHouse kit tokens (design/routerhouse-brand-2026-12-08/kit/tokens.json,
// dark theme): ember accent #FD7716, cream ink #FEF4E3, muted #B5AA94. The mark is Roofline (owner pick 2026-12-08): a roof
// with the route dot branching to venues below, drawn here as text, never as an image.

export const TOKENS = { accent: '#FD7716', ink: '#FEF4E3', muted: '#B5AA94', up: '#5BC26A', down: '#FF5C73' } as const;

export interface Style { color: boolean }

/** Colour only on a TTY, never with NO_COLOR, --json or TERM=dumb. FORCE_COLOR=1 turns it on (for screenshots). */
export function styleFor(opts: { json?: boolean; noColor?: boolean; isTTY?: boolean; env?: Record<string, string | undefined> }): Style {
  const env = opts.env ?? (typeof process !== 'undefined' ? process.env : {});
  if (opts.json || opts.noColor) return { color: false };
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return { color: false };
  if (env.FORCE_COLOR && env.FORCE_COLOR !== '0') return { color: true };
  if (env.TERM === 'dumb') return { color: false };
  return { color: !!opts.isTTY };
}

function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255};${(n >> 8) & 255};${n & 255}`;
}
const paint = (st: Style, hex: string, s: string, bold = false): string =>
  st.color ? `\x1b[${bold ? '1;' : ''}38;2;${rgb(hex)}m${s}\x1b[0m` : s;

export const accent = (st: Style, s: string, bold = false) => paint(st, TOKENS.accent, s, bold);
export const ink = (st: Style, s: string, bold = false) => paint(st, TOKENS.ink, s, bold);
export const muted = (st: Style, s: string) => paint(st, TOKENS.muted, s);

/** The Roofline mark (5 lines) beside the wordmark. Roof in ink, the route dot and its branches in ember. */
export function banner(st: Style, version: string): string {
  const roof = (s: string) => ink(st, s, true);
  const route = (s: string) => accent(st, s, true);
  const lines = [
    `   ${roof('╱╲')}`,
    `  ${roof('╱  ╲')}     ${ink(st, 'Router', true)}${accent(st, 'House', true)}`,
    `   ${route(' ●')}      ${muted(st, `by Gully Core · v${version}`)}`,
    `   ${route('╱ ╲')}`,
    `  ${route('●   ●')}    ${muted(st, 'one swap API across chains')}`,
  ];
  return lines.join('\n');
}

/** One-line header for command output: small mark + wordmark. */
export function header(st: Style): string {
  return `${ink(st, '╱╲', true)} ${ink(st, 'Router', true)}${accent(st, 'House', true)}`;
}

/** A one-line next-step hint. */
export function hint(st: Style, s: string): string {
  return muted(st, `next: ${s}`);
}
