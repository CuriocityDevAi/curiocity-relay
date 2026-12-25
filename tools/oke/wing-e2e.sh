#!/usr/bin/env bash
# 오케 자리에서 Wing 걷기: tester 로. bash wing-e2e.sh <spec 이름…> [playwright 옵션]
set -euo pipefail
cd /home/claude/wtA/apps/commerce-core
export NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/home/claude/oke/fontmock.js PLAYWRIGHT_BROWSERS_PATH=/home/tester/pw
W=$PWD/../wing
dropdb --if-exists --force storeport_wing_e2e; createdb storeport_wing_e2e
(
export DATABASE_URL=postgres://$(whoami)@localhost:5432/storeport_wing_e2e JWT_SECRET=local COOKIE_SECRET=local STORE_CORS=http://localhost:8329 ADMIN_CORS=http://localhost:9329 AUTH_CORS=http://localhost:9329
export XENDIT_API_KEY=xnd_development_fake XENDIT_WEBHOOK_TOKEN=wing-e2e-webhook WING_TALK_LINK_SECRET=made-up-talk-secret-for-e2e-0123456789 WING_ASK_APP_ID=toko-uji PHONE_CODE_SECRET=made-up-phone-code-secret-for-e2e MEDUSA_DISABLE_TELEMETRY=true
export NODE_OPTIONS="--require $W/e2e/fake-xendit.cjs --require $W/e2e/fake-phone-code.cjs"
{ npx medusa db:migrate; npx medusa exec ./src/scripts/seed-soopsok.ts; npx medusa user -e wing-e2e@example.com -p wing-e2e-local; } >/tmp/wing-setup.log 2>&1
exec node node_modules/@medusajs/cli/cli.js develop -p 9329 >/tmp/wing-core.log 2>&1
) &
trap 'pkill -P $! ; kill $! 2>/dev/null || true' EXIT
for _ in $(seq 240); do curl -fso /dev/null http://localhost:9329/health && break; sleep 1; done
cd "$W"; bash e2e/run.sh "$@"
