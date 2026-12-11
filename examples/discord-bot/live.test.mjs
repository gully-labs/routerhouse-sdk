// A check against the REAL Discord API, only when ROUTERHOUSE_TEST_DISCORD_TOKEN, ROUTERHOUSE_TEST_DISCORD_APP_ID and
// ROUTERHOUSE_TEST_DISCORD_PUBLIC_KEY are set (a throwaway test app; never commit them). It reads the app, compares its
// public key, and registers the two slash commands on that app. It posts no message.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDS } from './bot.mjs';

const { ROUTERHOUSE_TEST_DISCORD_TOKEN: token, ROUTERHOUSE_TEST_DISCORD_APP_ID: app, ROUTERHOUSE_TEST_DISCORD_PUBLIC_KEY: key } = process.env;
test('live Discord: the app, its public key and the slash commands', { skip: !(token && app && key) && 'set ROUTERHOUSE_TEST_DISCORD_TOKEN, _APP_ID and _PUBLIC_KEY to run' }, async () => {
  const api = async (path, init = {}) => { const r = await fetch(`https://discord.com/api/v10${path}`, { ...init, headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(20_000) }); return [r.status, await r.json().catch(() => null)]; };
  const [s1, me] = await api('/applications/@me');
  assert.equal(s1, 200, 'applications/@me: is the bot token right?');
  assert.equal(me.id, app, 'the token belongs to another app');
  assert.equal(String(me.verify_key).toLowerCase(), key.toLowerCase(), 'the public key is not this app\'s');
  const [s2, cmds] = await api(`/applications/${app}/commands`, { method: 'PUT', body: JSON.stringify(COMMANDS) });
  assert.equal(s2, 200); assert.deepEqual(cmds.map((c) => c.name).sort(), ['quote', 'venues']);
});
