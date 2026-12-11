// scripts/__tests__/ci-box-find-node.test.mjs — M1-1211-F
// health.sh 의 find_node / peer_watch_air node 탐색.
// 실행: node --test scripts/__tests__/ci-box-find-node.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(path.join(__dirname, '..', 'ci-box', 'health.sh'), 'utf8');

function extract(name) {
  const m = SRC.match(new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?\\n\\}\\n`, 'm'));
  assert.ok(m, `${name} 함수 없음`);
  return m[0];
}

function stub(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '#!/bin/sh\necho "ran $0"\n', { mode: 0o755 });
  return file;
}

// 이 머신의 실제 node 가 잡히지 않게 시스템 절대경로를 가짜 root 로 바꾼다.
function run({ nvm = [], system = [], call = 'find_node || echo NONE' }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'find-node-'));
  const home = path.join(root, 'home');
  fs.mkdirSync(home);
  for (const v of nvm) stub(path.join(home, '.nvm/versions/node', v, 'bin/node'));
  for (const p of system) stub(path.join(root, p));
  stub(path.join(root, 'relay/scripts/peer-watch.mjs'));
  const fns = (extract('find_node') + extract('peer_watch_air'))
    .replaceAll('/opt/homebrew/bin/node', `${root}/opt/homebrew/bin/node`)
    .replaceAll('/usr/local/bin/node', `${root}/usr/local/bin/node`);
  const script = `set -uo pipefail\n_log() { echo "$*"; }\nRELAY_CLONE_DIR='${root}/relay'\n${fns}\n${call}\n`;
  const out = execFileSync('/bin/bash', ['-c', script], { env: { HOME: home, PATH: '/usr/bin:/bin' } })
    .toString().trim();
  fs.rmSync(root, { recursive: true, force: true });
  return out.replaceAll(root, '');
}

test('nvm 에만 node 가 있으면 선택', () => {
  assert.equal(run({ nvm: ['v20.19.6'] }), '/home/.nvm/versions/node/v20.19.6/bin/node');
});

test('두 버전이면 높은 쪽 (문자열이 아닌 숫자 비교)', () => {
  assert.equal(run({ nvm: ['v9.11.2', 'v20.19.6'] }), '/home/.nvm/versions/node/v20.19.6/bin/node');
  assert.equal(run({ nvm: ['v20.9.0', 'v20.19.6'] }), '/home/.nvm/versions/node/v20.19.6/bin/node');
});

test('기존 후보가 nvm 보다 우선', () => {
  assert.equal(run({ nvm: ['v22.0.0'], system: ['usr/local/bin/node'] }), '/usr/local/bin/node');
});

test('어디에도 없으면 실패', () => {
  assert.equal(run({}), 'NONE');
});

test('peer_watch_air: nvm node 로 실행하고 결과 줄을 남김', () => {
  const out = run({ nvm: ['v20.19.6'], call: 'peer_watch_air' });
  assert.equal(out, 'peer-watch(air): ran /home/.nvm/versions/node/v20.19.6/bin/node');
});

test('peer_watch_air: 못 찾으면 nvm 확인 문구 로그', () => {
  assert.match(run({ call: 'peer_watch_air' }), /node 없음\(nvm 경로도 확인함\)/);
});
