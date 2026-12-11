// The shared parts of every package README: the banner + badges at the top (<!-- rh:head -->), and the "For AI
// agents", links and support sections at the bottom (<!-- rh:foot -->). Edit them here, then run
// `node tools/readmes.mjs`; tools/readmes.test.mjs fails when a README differs (`--check` prints which).
// Images are absolute https URLs (npm shows READMEs from the registry, not from GitHub): the banners are served at
// https://routerhouse.xyz/brand/npm/<id>.gif (gully-ops sites/routerhouse/src/brand/npm, same bytes as brand/npm/ here)
// and the social marks at https://routerhouse.xyz/marks/social/ (the official files, byte-identical).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const REPO = 'https://github.com/routerhouse/routerhouse-sdk';
export const BANNER_BASE = 'https://routerhouse.xyz/brand/npm/';

/** One row per README. `npm` = the npm name (null: not an npm package), `tag` = npm dist-tag for the badge. */
export const PAGES = [
  { file: 'packages/sdk/README.md', id: 'sdk', npm: '@routerhouse/sdk', line: 'TypeScript client for the RouterHouse swap API', skillInPackage: true },
  { file: 'packages/react/README.md', id: 'react', npm: '@routerhouse/react', line: 'React hooks for quotes and orders' },
  { file: 'packages/widget/README.md', id: 'widget', npm: '@routerhouse/widget', line: 'A swap box for any page: one script tag or React' },
  { file: 'packages/react-native/README.md', id: 'react-native', npm: '@routerhouse/react-native', line: 'The SDK plus a native swap sheet' },
  { file: 'packages/cli/README.md', id: 'cli', npm: 'routerhouse', line: 'Quotes, venues and unsigned orders from your terminal' },
  { file: 'packages/create-routerhouse/README.md', id: 'create-routerhouse', npm: 'create-routerhouse', line: 'Start a RouterHouse app in one command' },
  { file: 'packages/mcp/README.md', id: 'mcp', npm: '@routerhouse/mcp', line: 'Quotes and unsigned orders for AI agents' },
  { file: 'packages/stealth/README.md', id: 'stealth', npm: '@routerhouse/stealth', tag: 'experimental', line: 'Experimental, switched off: stealth addresses' },
  { file: 'clients/python/README.md', id: 'python', npm: null, line: 'Python client for the RouterHouse swap API' },
  { file: 'clients/go/README.md', id: 'go', npm: null, line: 'Go client for the RouterHouse swap API' },
];

const SOCIAL = 'https://routerhouse.xyz/marks/social/';
const enc = encodeURIComponent;
const badge = (alt, img, href) => `<a href="${href}"><img alt="${alt}" src="${img}"></a>`;

export function head(p) {
  const name = p.npm ?? p.file.split('/')[1];
  const b = [];
  if (p.npm) {
    const tag = p.tag ? `/${p.tag}` : '';
    b.push(badge(p.tag ? `npm (${p.tag})` : 'npm', `https://img.shields.io/npm/v/${enc(p.npm)}${tag}?label=npm${p.tag ? `%20${p.tag}` : ''}&color=FD7716`, `https://www.npmjs.com/package/${p.npm}`));
  }
  b.push(badge('MIT license', 'https://img.shields.io/badge/license-MIT-0F0E0B', `${REPO}/blob/main/LICENSE`));
  // CI badge from the repo's current home; GitHub redirects it after the move to the routerhouse organization
  b.push(badge('CI', 'https://github.com/gully-labs/routerhouse-sdk/actions/workflows/ci.yml/badge.svg', `${REPO}/actions/workflows/ci.yml`));
  // a static badge: shields.io cannot reach the API from its servers (it showed "down" while the API answered 200)
  b.push(badge('Status page', 'https://img.shields.io/badge/status-status.routerhouse.xyz-0F0E0B', 'https://status.routerhouse.xyz'));
  return [
    '<!-- rh:head (shared: edit tools/readmes.mjs, then node tools/readmes.mjs) -->',
    '<p align="center">',
    `  <a href="https://routerhouse.xyz"><img src="${BANNER_BASE}${p.id}.gif" width="960" alt="RouterHouse by Gully Core: ${name}. ${p.line}."></a>`,
    '</p>',
    '<p align="center">',
    ...b.map((x) => `  ${x}`),
    '</p>',
    '<!-- /rh:head -->',
  ].join('\n');
}

export function foot(p) {
  const skill = p.skillInPackage
    ? '- Agent skill: `npx skills add docs.routerhouse.xyz`. It also ships inside this package (`skills/routerhouse/SKILL.md`), so `npx skills sync` links it from `node_modules`.'
    : '- Agent skill: `npx skills add docs.routerhouse.xyz` (the same file is in the repo: [`skills/routerhouse`](' + REPO + '/tree/main/skills/routerhouse)).';
  return [
    '<!-- rh:foot (shared: edit tools/readmes.mjs, then node tools/readmes.mjs) -->',
    '## For AI agents',
    '',
    '- Build **unsigned** orders only. The user\'s own wallet signs and sends. RouterHouse never signs, and nothing here holds a key.',
    '- Never ask for, store or print a private key, seed phrase or wallet password.',
    '- Before the user signs, show the minimum out, the router fee, the fair-price verdict and the safety checks. Never',
    '  call a route the cheapest or the top price: say it is the route RouterHouse chose from the venues it compared.',
    '- A feature that is not open yet answers `NOT_OPEN_YET`. Report it; do not work around it.',
    skill,
    `- Rules for agents in this repo: [AGENTS.md](${REPO}/blob/main/AGENTS.md). Plain-text docs for models: https://docs.routerhouse.xyz/llms.txt`,
    '- MCP server on your own computer (stdio): `npx routerhouse mcp` ([`@routerhouse/mcp`](https://www.npmjs.com/package/@routerhouse/mcp)).',
    '',
    '## Links',
    '',
    '<p>',
    '  <a href="https://routerhouse.xyz"><img src="https://routerhouse.xyz/kit/mark/mark-roofline-on-light.svg" height="16" alt=""> Website</a> ·',
    '  <a href="https://docs.routerhouse.xyz/sdks/">Docs</a> ·',
    '  <a href="https://docs.routerhouse.xyz/api-reference/">API reference</a> ·',
    '  <a href="https://status.routerhouse.xyz">Status</a> ·',
    `  <a href="https://x.com/RouterHouse"><img src="${SOCIAL}x-black.png" height="14" alt=""> X</a> ·`,
    `  <a href="https://t.me/Router_House"><img src="${SOCIAL}telegram.svg" height="14" alt=""> Telegram</a> ·`,
    `  <a href="https://t.me/routerhousebot"><img src="${SOCIAL}telegram.svg" height="14" alt=""> Bot</a> ·`,
    `  <a href="https://github.com/routerhouse"><img src="${SOCIAL}github-black.svg" height="14" alt=""> GitHub</a>`,
    '</p>',
    '',
    '## Support and security',
    '',
    `Questions: the [Telegram channel](https://t.me/Router_House) or a [GitHub issue](${REPO}/issues). Security problems:`,
    'write to team@gullylabs.xyz, not a public issue. Service health: https://status.routerhouse.xyz.',
    '',
    'MIT. RouterHouse by Gully Core.',
    '<!-- /rh:foot -->',
  ].join('\n');
}

const block = (s, tag, body) => {
  const re = new RegExp(`<!-- rh:${tag}[^>]*-->[\\s\\S]*?<!-- /rh:${tag} -->`);
  if (!re.test(s)) throw new Error(`no <!-- rh:${tag} --> block`);
  return s.replace(re, () => body);
};

export function render(p, s) {
  return block(block(s.replace(/\r\n/g, '\n'), 'head', head(p)), 'foot', foot(p));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let drift = 0;
  for (const p of PAGES) {
    const f = new URL(p.file, ROOT);
    const cur = readFileSync(f, 'utf8');
    const next = render(p, cur);
    if (cur.replace(/\r\n/g, '\n') === next) continue;
    if (process.argv.includes('--check')) { console.error(`${p.file}: shared parts differ (node tools/readmes.mjs)`); drift++; } else writeFileSync(f, next);
  }
  if (drift) process.exit(1);
}
