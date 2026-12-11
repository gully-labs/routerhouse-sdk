#!/usr/bin/env bash
# Runs every example: offline tests always, live quotes with LIVE=1, and the Next.js production build with NEXT=1.
# Meant for a box (containers, no local toolchains needed):  LIVE=1 NEXT=1 bash tools/examples-check.sh
set -uo pipefail
cd "$(dirname "$0")/../examples"
E=$PWD; fail=0
run() { local name=$1; shift; echo "== $name"; if "$@"; then echo "ok   $name"; else echo "FAIL $name"; fail=1; fi; }
D=(docker run --rm --init --memory 1g --cpus 1 -e HOME=/tmp -e LIVE="${LIVE:-}" --user "$(id -u):$(id -g)" -v "$E":/e)
run node-backend   "${D[@]}" -w /e/node-backend node:22-alpine node --test quote.test.mjs chains.test.mjs
# the bots: the logic, then the real wire against a stand-in Bot API / signed test interactions (no network, no token)
run telegram-bot   "${D[@]}" -w /e/telegram-bot node:22-alpine node --test bot.test.mjs
run discord-bot    "${D[@]}" -w /e/discord-bot node:22-alpine node --test bot.test.mjs
run python         "${D[@]}" -w /e/python python:3.12-alpine python -m unittest -v test_quote
run go             "${D[@]}" -e GOCACHE=/tmp/gocache -w /e/go golang:1.23-alpine go test ./...
run node-bot       "${D[@]}" -w /e/node-bot node:22-alpine node --test bot.test.mjs
# the Vite starter's quote code; with HOSTED_SDK (a path under examples/, e.g. after tools/build-hosted.mjs --out examples/.hosted) also live through the hosted SDK file
run vite-swap      "${D[@]}" -e HOSTED_SDK="${HOSTED_SDK:+/e/$HOSTED_SDK}" -w /e/vite-swap node:22-alpine node --test quote.test.mjs
run html-hosted    sh -c 'grep -q "https://routerhouse.xyz/sdk/[0-9.]*/routerhouse-widget.js" html-hosted/index.html && grep -q "integrity=\"sha384-" html-hosted/index.html && grep -q "crossorigin=\"anonymous\"" html-hosted/index.html'
run html-widget    sh -c 'grep -q "<routerhouse-swap" html-widget/index.html && grep -q "routerhouse-widget-0.1.0.js" html-widget/index.html'
if [ "${NEXT:-0}" = 1 ]; then
  run nextjs-swap  docker run --rm --init --memory 2500m --cpus 2 -e HOME=/tmp -e NEXT_TELEMETRY_DISABLED=1 --user "$(id -u):$(id -g)" -v "$E/nextjs-swap":/w -w /w node:22 sh -c 'npm install --no-audit --no-fund --loglevel=error && npm run build'
fi
# the WordPress plugin: PHP lint + its checks on the oldest and a current PHP (WP=1; needs `node integrations/wordpress/build.mjs` first for the bundled-file check)
if [ "${WP:-0}" = 1 ]; then
  W=$(cd "$E/../integrations/wordpress" && pwd)
  for php in 7.4 8.3; do
    run "wordpress php$php" docker run --rm --init --memory 512m --cpus 1 --user "$(id -u):$(id -g)" -v "$W":/w -w /w php:$php-cli-alpine sh -c 'for f in routerhouse-swap/*.php routerhouse-swap/block/*.php; do php -l "$f" >/dev/null || exit 1; done && php tests/plugin.test.php'
  done
fi
# one live quote per chain (Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Solana) in each language; a busy router is retried by the starters
if [ -n "${LIVE:-}" ]; then
  # (asked once more after a pause when a chain had no quote: a busy router is an answer, not a broken starter)
  run "python all chains" "${D[@]}" -w /e/python python:3.12-alpine sh -c 'python quote.py all || { sleep 20; python quote.py all; }'
  run "go all chains"     "${D[@]}" -e GOCACHE=/tmp/gocache -w /e/go golang:1.23-alpine sh -c 'go run . all || { sleep 20; go run . all; }'
  run "node all chains"   "${D[@]}" -w /e/node-backend node:22-alpine sh -c 'node chains.mjs all || { sleep 20; node chains.mjs all; }'
fi
# the hosted URLs answer with the pinned bytes and the right headers (HOSTED_LIVE=1, once routerhouse.xyz serves /sdk/)
if [ "${HOSTED_LIVE:-0}" = 1 ]; then
  run hosted-live  "${D[@]}" -v "$E/..":/r -w /r node:22-alpine node tools/hosted-live-check.mjs
fi
[ $fail = 0 ] && echo "ALL EXAMPLES PASS" || { echo "SOME EXAMPLES FAILED"; exit 1; }
