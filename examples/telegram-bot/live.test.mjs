// A check against the REAL Telegram Bot API, only when ROUTERHOUSE_TEST_TG_TOKEN is set (a throwaway test bot's token
// from @BotFather, in your environment; never commit it). It sets and reads the command list and sends nothing to anyone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDS } from './index.mjs';

const token = process.env.ROUTERHOUSE_TEST_TG_TOKEN;
test('live Telegram: the token works and the bot\'s commands are registered', { skip: !token && 'set ROUTERHOUSE_TEST_TG_TOKEN to run' }, async () => {
  const api = async (method, body) => (await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}), signal: AbortSignal.timeout(20_000) })).json();
  const me = await api('getMe');
  assert.equal(me.ok, true, 'getMe: is the token right?'); assert.equal(me.result.is_bot, true);
  assert.equal((await api('setMyCommands', { commands: COMMANDS })).ok, true);
  assert.deepEqual((await api('getMyCommands')).result, COMMANDS);
  const hook = await api('getWebhookInfo');
  assert.equal(hook.result.url, '', 'this bot uses long polling: remove the webhook (deleteWebhook) before running index.mjs');
});
