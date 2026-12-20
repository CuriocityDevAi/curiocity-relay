#!/bin/bash
# tp.sh <sha> <branch> : 일반 계정으로 push (pre-push 시험이 관리자 계정으로는 Postgres 를 못 띄운다)
cd /home/tester/sp || exit 1
R="runuser -u tester -- env -u GIT_CONFIG_GLOBAL HOME=/home/tester GIT_SSL_CAINFO=/home/tester/ca/ca-bundle.crt SSL_CERT_FILE=/home/tester/ca/ca-bundle.crt NODE_EXTRA_CA_CERTS=/home/tester/ca/ca-bundle.crt PATH=$PATH"
git -C /home/claude/storeport bundle create -q /home/tester/x.bundle "tp-$2" ^origin/main 2>/dev/null || exit 2
chown tester /home/tester/x.bundle
$R git fetch -q origin main && $R git fetch -q /home/tester/x.bundle "tp-$2:tp-$2" -f && $R git checkout -q -f --detach "$1" && $R pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1
$R git push origin "$1:$2"; echo "EXIT $?"
