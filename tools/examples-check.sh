#!/usr/bin/env bash
# Runs every example: offline tests always, live quotes with LIVE=1, and the Next.js production build with NEXT=1.
# Meant for a box (containers, no local toolchains needed):  LIVE=1 NEXT=1 bash tools/examples-check.sh
set -uo pipefail
cd "$(dirname "$0")/../examples"
E=$PWD; fail=0
run() { local name=$1; shift; echo "== $name"; if "$@"; then echo "ok   $name"; else echo "FAIL $name"; fail=1; fi; }
D=(docker run --rm --init --memory 1g --cpus 1 -e HOME=/tmp -e LIVE="${LIVE:-}" --user "$(id -u):$(id -g)" -v "$E":/e)
run node-backend   "${D[@]}" -w /e/node-backend node:22-alpine node --test quote.test.mjs
run telegram-bot   "${D[@]}" -w /e/telegram-bot node:22-alpine node --test bot.test.mjs
run python         "${D[@]}" -w /e/python python:3.12-alpine python -m unittest -v test_quote
run go             "${D[@]}" -e GOCACHE=/tmp/gocache -w /e/go golang:1.23-alpine go test ./...
run html-widget    sh -c 'grep -q "<routerhouse-swap" html-widget/index.html && grep -q "routerhouse-widget-0.1.0.js" html-widget/index.html'
if [ "${NEXT:-0}" = 1 ]; then
  run nextjs-swap  docker run --rm --init --memory 2500m --cpus 2 -e HOME=/tmp -e NEXT_TELEMETRY_DISABLED=1 --user "$(id -u):$(id -g)" -v "$E/nextjs-swap":/w -w /w node:22 sh -c 'npm install --no-audit --no-fund --loglevel=error && npm run build'
fi
[ $fail = 0 ] && echo "ALL EXAMPLES PASS" || { echo "SOME EXAMPLES FAILED"; exit 1; }
