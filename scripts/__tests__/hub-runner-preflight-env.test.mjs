// M1-1212-G — self-update 시험은 러너 launchd 환경(HOME·PATH 만 · LANG 없음)에서도 통과해야 한다.
// 터미널에서는 통과하고 launchd 에서만 실패해 러너가 옛 버전에 묶였던 사고(2026-12-12) 재현 방지.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = /TARGET_RUNNER="\$\{TARGET:-([^}"]+)\}"/.exec(readFileSync(join(SCRIPTS, 'hub-runner-install.sh'), 'utf8'))[1];

test('paste-send 시험: LANG 없는 launchd 환경 · 로케일 C 환경에서 통과', () => {
  for (const extra of [{}, { LC_ALL: 'C' }]) {
    const r = spawnSync(process.execPath, [join(SCRIPTS, target), '--selftest-m1211c-paste-send'], {
      encoding: 'utf8', timeout: 60_000,
      env: { HOME: homedir(), PATH: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin', ...extra },
    });
    assert.equal(r.status, 0, r.stderr.slice(0, 400));
  }
});
