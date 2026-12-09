import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// No component builds markup from strings: data from the network can only ever become text.
test('no innerHTML / outerHTML / insertAdjacentHTML / document.write in the widget or Kit sources', () => {
  const dir = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) && files.push(p); } };
  walk(dir);
  assert.ok(files.length >= 10, 'found the sources');
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /\.(innerHTML|outerHTML)\b|insertAdjacentHTML|document\.write|dangerouslySetInnerHTML|createContextualFragment/, f);
  }
});

// Owner wording rules for the UI text.
test('no "safe", "verified token" or audit wording in component text', () => {
  const dir = new URL('../src/kit/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  for (const f of readdirSync(dir)) {
    const strings = readFileSync(join(dir, f), 'utf8').match(/'[^'\n]*'|`[^`\n]*`/g) ?? [];
    for (const s of strings) assert.doesNotMatch(s, /\bsafe\b|verified token|audited/i, `${f}: ${s}`);
  }
});
