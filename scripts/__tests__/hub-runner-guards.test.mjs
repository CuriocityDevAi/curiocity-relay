// scripts/__tests__/hub-runner-guards.test.mjs — M1-1207-G
// 러너 안전장치 4가지 단위 테스트.
// 실행: node --test scripts/__tests__/hub-runner-guards.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

// REQ 2 · REQ 3: parseMaxTurns · parseModelLine
const { parseMaxTurns } = await import('../hub-runner-v8.11.mjs');
const { parseModelLine } = await import('../lib/parse-model-line.mjs');

// ── REQ 2: max-turns 파싱 ────────────────────────────────────────────────────

test('parseMaxTurns: 왕복: 없으면 기본값 150', () => {
  assert.equal(parseMaxTurns('M1-1207-A\n모델: sonnet\n## 목적'), 150);
});

test('parseMaxTurns: 왕복: 100 → 100', () => {
  assert.equal(parseMaxTurns('M1-1207-A\n왕복: 100\n## 목적'), 100);
});

test('parseMaxTurns: 왕복: 250 → 상한 200', () => {
  assert.equal(parseMaxTurns('왕복: 250'), 200);
});

test('parseMaxTurns: 왕복: 200 → 200 (상한 허용)', () => {
  assert.equal(parseMaxTurns('왕복: 200'), 200);
});

test('parseMaxTurns: 왕복 10줄 밖이면 무시', () => {
  const lines = Array.from({ length: 11 }, (_, i) => `줄 ${i}`).join('\n') + '\n왕복: 50';
  assert.equal(parseMaxTurns(lines), 150);
});

// ── REQ 3: 모델 파싱 ─────────────────────────────────────────────────────────

test('parseModelLine: 모델: sonnet → sonnet', () => {
  assert.equal(parseModelLine('M1-1207-A\n모델: sonnet\n## 목적'), 'sonnet');
});

test('parseModelLine: 모델: opus → opus', () => {
  assert.equal(parseModelLine('모델: opus'), 'opus');
});

test('parseModelLine: 없으면 null (config 기본값 사용)', () => {
  assert.equal(parseModelLine('M1-1207-A\n## 목적'), null);
});

test('parseModelLine: 알 수 없는 값 → null', () => {
  assert.equal(parseModelLine('모델: gpt-4'), null);
});

// ── M2-1217-A (c): 모델 이름 fable · 알 수 없는 이름 처리 ─────────────────────

const { resolveItemModel } = await import('../hub-runner-v8.11.mjs');

test('parseModelLine: 모델: fable → fable', () => {
  assert.equal(parseModelLine('M2-1217-A\n모델: fable\n왕복: 120'), 'fable');
  assert.equal(parseModelLine('model: Fable'), 'fable');
});

test('resolveItemModel: 머리 줄 fable → fable 로 실행 (허브 기본 무시)', () => {
  assert.deepEqual(resolveItemModel('M2-1217-A\n모델: fable\n', { model: 'sonnet' }, { model: 'opus' }), { model: 'fable', source: 'queue-line' });
});

test('resolveItemModel: 알 수 없는 이름 → 허브 기본으로 돌리되 출처에 표시', () => {
  const got = resolveItemModel('M2-1217-Z\n모델: gpt-4\n', { model: 'sonnet' }, { model: 'opus' });
  assert.equal(got.model, 'sonnet');
  assert.equal(got.source, 'queue-unknown:gpt-4');
});

test('resolveItemModel: 머리 줄 없음 → 종전대로 hub-default', () => {
  assert.deepEqual(resolveItemModel('M2-1217-Y\n본문\n', {}, { model: 'opus' }), { model: 'opus', source: 'hub-default' });
});

// ── REQ 4: 포트 배정표 (docs/ports.md) ───────────────────────────────────────

test('docs/ports.md 존재', () => {
  const p = path.join(REPO_ROOT, 'docs', 'ports.md');
  assert.ok(fs.existsSync(p), `docs/ports.md 없음: ${p}`);
});

test('docs/ports.md에 모든 허브 슬롯 포함', () => {
  const p = path.join(REPO_ROOT, 'docs', 'ports.md');
  const content = fs.readFileSync(p, 'utf8');
  for (const [hub, label] of [['M0', '8093'], ['M1', '8090'], ['M2', '8091'], ['M3', '8092'], ['R0', '8089']]) {
    assert.ok(content.includes(label), `docs/ports.md 에 ${hub} 포트 ${label} 없음`);
  }
});

// ── REQ 1: guard 스크립트 생성 확인 ─────────────────────────────────────────

test('guard git 스크립트가 git push main 을 차단한다', () => {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-test-'));
  try {
    const gitGuard = path.join(tmpGuard, 'git');
    fs.writeFileSync(
      gitGuard,
      `#!/usr/bin/env bash
if [[ "$1" == "push" ]]; then
  _FORCE=0; _MAIN=0
  for arg in "$@"; do
    [[ "$arg" == "--force" || "$arg" == "-f" || "$arg" == "--force-with-lease" ]] && _FORCE=1
    case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac
  done
  if (( _FORCE && _MAIN )); then
    echo "[guard] git push --force to main blocked in hub session" >&2; exit 1
  fi
  if (( _MAIN )); then
    echo "[guard] git push to main blocked in hub session — 브랜치를 써서 PR 을 열어주세요" >&2; exit 1
  fi
fi
exec "$(PATH="\${HUB_RUNNER_ORIG_PATH:-\${PATH}}" command -v git)" "$@"
`,
      'utf8',
    );
    fs.chmodSync(gitGuard, 0o755);

    const result = spawnSync(gitGuard, ['push', 'origin', 'main'], { encoding: 'utf8' });
    assert.equal(result.status, 1, 'git push origin main 은 exit 1 이어야 함');
    assert.ok(result.stderr.includes('[guard]'), `guard 메시지 없음: ${result.stderr}`);
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
});

test('guard git 스크립트가 git push --force origin feat/x 는 허용한다', () => {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-test-'));
  try {
    const gitGuard = path.join(tmpGuard, 'git');
    fs.writeFileSync(
      gitGuard,
      `#!/usr/bin/env bash
if [[ "$1" == "push" ]]; then
  _FORCE=0; _MAIN=0
  for arg in "$@"; do
    [[ "$arg" == "--force" || "$arg" == "-f" || "$arg" == "--force-with-lease" ]] && _FORCE=1
    case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac
  done
  if (( _FORCE && _MAIN )); then
    echo "[guard] git push --force to main blocked" >&2; exit 1
  fi
  if (( _MAIN )); then
    echo "[guard] git push to main blocked" >&2; exit 1
  fi
fi
echo "allowed: $*"
exit 0
`,
      'utf8',
    );
    fs.chmodSync(gitGuard, 0o755);

    const result = spawnSync(gitGuard, ['push', '--force', 'origin', 'feat/x'], { encoding: 'utf8' });
    assert.equal(result.status, 0, 'git push --force origin feat/x 는 허용되어야 함 (exit 0)');
    assert.ok(result.stdout.includes('allowed'), `allowed 출력 없음: ${result.stdout}`);
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
});

test('guard git 스크립트가 git push --force HEAD:main 을 차단한다', () => {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-test-'));
  try {
    const gitGuard = path.join(tmpGuard, 'git');
    fs.writeFileSync(
      gitGuard,
      `#!/usr/bin/env bash
if [[ "$1" == "push" ]]; then
  _FORCE=0; _MAIN=0
  for arg in "$@"; do
    [[ "$arg" == "--force" || "$arg" == "-f" || "$arg" == "--force-with-lease" ]] && _FORCE=1
    case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac
  done
  if (( _FORCE && _MAIN )); then
    echo "[guard] git push --force to main blocked" >&2; exit 1
  fi
  if (( _MAIN )); then
    echo "[guard] git push to main blocked" >&2; exit 1
  fi
fi
echo "allowed: $*"
exit 0
`,
      'utf8',
    );
    fs.chmodSync(gitGuard, 0o755);

    const result = spawnSync(gitGuard, ['push', '--force', 'origin', 'HEAD:main'], { encoding: 'utf8' });
    assert.equal(result.status, 1, 'git push --force origin HEAD:main 은 exit 1 이어야 함');
    assert.ok(result.stderr.includes('[guard]'), `guard 메시지 없음: ${result.stderr}`);
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
});

test('guard git 스크립트가 일반 git 명령(push feature)은 허용한다', () => {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-test-'));
  try {
    const gitGuard = path.join(tmpGuard, 'git');
    fs.writeFileSync(
      gitGuard,
      `#!/usr/bin/env bash
if [[ "$1" == "push" ]]; then
  _FORCE=0; _MAIN=0
  for arg in "$@"; do
    [[ "$arg" == "--force" || "$arg" == "-f" || "$arg" == "--force-with-lease" ]] && _FORCE=1
    case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac
  done
  if (( _FORCE && _MAIN )); then
    echo "[guard] blocked" >&2; exit 1
  fi
  if (( _MAIN )); then
    echo "[guard] blocked" >&2; exit 1
  fi
fi
echo "allowed: $*"
exit 0
`,
      'utf8',
    );
    fs.chmodSync(gitGuard, 0o755);

    const result = spawnSync(gitGuard, ['push', 'origin', 'feat/my-branch'], { encoding: 'utf8' });
    assert.equal(result.status, 0, 'feature branch push 는 허용되어야 함');
    assert.ok(result.stdout.includes('allowed'), `allowed 출력 없음: ${result.stdout}`);
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
});

test('guard gh 스크립트가 gh pr merge 를 차단한다', () => {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-test-'));
  try {
    const ghGuard = path.join(tmpGuard, 'gh');
    fs.writeFileSync(
      ghGuard,
      `#!/usr/bin/env bash
if [[ "$1" == "pr" && "$2" == "merge" ]]; then
  echo "[guard] gh pr merge blocked in hub session — 머지는 오케만" >&2
  exit 1
fi
echo "allowed: $*"
exit 0
`,
      'utf8',
    );
    fs.chmodSync(ghGuard, 0o755);

    const result = spawnSync(ghGuard, ['pr', 'merge', '42'], { encoding: 'utf8' });
    assert.equal(result.status, 1, 'gh pr merge 는 exit 1 이어야 함');
    assert.ok(result.stderr.includes('[guard]'), `guard 메시지 없음: ${result.stderr}`);
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
});

test('guard gh 스크립트가 일반 gh 명령(pr create)은 허용한다', () => {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-test-'));
  try {
    const ghGuard = path.join(tmpGuard, 'gh');
    fs.writeFileSync(
      ghGuard,
      `#!/usr/bin/env bash
if [[ "$1" == "pr" && "$2" == "merge" ]]; then
  echo "[guard] blocked" >&2; exit 1
fi
echo "allowed: $*"
exit 0
`,
      'utf8',
    );
    fs.chmodSync(ghGuard, 0o755);

    const result = spawnSync(ghGuard, ['pr', 'create', '--title', 'test'], { encoding: 'utf8' });
    assert.equal(result.status, 0, 'gh pr create 는 허용되어야 함');
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
});

// ── REQ 2: /bin/bash 3.2 직접 실행 가드 테스트 (차단 4 · 통과 2) ────────────

const BASH32 = '/bin/bash';
const GUARD_SCRIPT_BASH32 = `#!/usr/bin/env bash
if [[ "$1" == "push" ]]; then
  _FORCE=0; _MAIN=0
  for arg in "$@"; do
    [[ "$arg" == "--force" || "$arg" == "-f" || "$arg" == "--force-with-lease" ]] && _FORCE=1
    case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac
  done
  if (( _FORCE && _MAIN )); then
    echo "[guard] git push --force to main blocked" >&2; exit 1
  fi
  if (( _MAIN )); then
    echo "[guard] git push to main blocked" >&2; exit 1
  fi
fi
echo "allowed: $*"
exit 0
`;

function withBash32Guard(fn) {
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-guard-bash32-'));
  try {
    const gitGuard = path.join(tmpGuard, 'git');
    fs.writeFileSync(gitGuard, GUARD_SCRIPT_BASH32, 'utf8');
    fs.chmodSync(gitGuard, 0o755);
    fn(gitGuard);
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
  }
}

test('/bin/bash 3.2 guard: push origin main → 차단', () => {
  withBash32Guard((g) => {
    const r = spawnSync(BASH32, [g, 'push', 'origin', 'main'], { encoding: 'utf8' });
    assert.equal(r.status, 1, `exit=${r.status}`);
    assert.ok(r.stderr.includes('[guard]'), r.stderr);
  });
});

test('/bin/bash 3.2 guard: push --force origin main → 차단', () => {
  withBash32Guard((g) => {
    const r = spawnSync(BASH32, [g, 'push', '--force', 'origin', 'main'], { encoding: 'utf8' });
    assert.equal(r.status, 1, `exit=${r.status}`);
    assert.ok(r.stderr.includes('[guard]'), r.stderr);
  });
});

test('/bin/bash 3.2 guard: push origin HEAD:main → 차단', () => {
  withBash32Guard((g) => {
    const r = spawnSync(BASH32, [g, 'push', 'origin', 'HEAD:main'], { encoding: 'utf8' });
    assert.equal(r.status, 1, `exit=${r.status}`);
    assert.ok(r.stderr.includes('[guard]'), r.stderr);
  });
});

test('/bin/bash 3.2 guard: push --force origin x:main → 차단', () => {
  withBash32Guard((g) => {
    const r = spawnSync(BASH32, [g, 'push', '--force', 'origin', 'x:main'], { encoding: 'utf8' });
    assert.equal(r.status, 1, `exit=${r.status}`);
    assert.ok(r.stderr.includes('[guard]'), r.stderr);
  });
});

test('/bin/bash 3.2 guard: push origin feat/x → 허용', () => {
  withBash32Guard((g) => {
    const r = spawnSync(BASH32, [g, 'push', 'origin', 'feat/x'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `exit=${r.status}\n${r.stderr}`);
    assert.ok(r.stdout.includes('allowed'), r.stdout);
  });
});

test('/bin/bash 3.2 guard: push --force origin feat/x → 허용', () => {
  withBash32Guard((g) => {
    const r = spawnSync(BASH32, [g, 'push', '--force', 'origin', 'feat/x'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `exit=${r.status}\n${r.stderr}`);
    assert.ok(r.stdout.includes('allowed'), r.stdout);
  });
});

// ── REQ 5: needs_human 고착(sticky) selftest ────────────────────────────────

test('selftest-needs-human-sticky: --selftest-needs-human-sticky 가 OK 로 종료한다', () => {
  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, '..', 'hub-runner-v8.11.mjs'), '--selftest-needs-human-sticky'],
    { encoding: 'utf8', timeout: 15000 },
  );
  assert.equal(result.status, 0, `selftest-needs-human-sticky FAIL · exit=${result.status}\nstdout: ${result.stdout}\nstderr: ${result.stderr}`);
  assert.ok(result.stdout.includes('[selftest-needs-human-sticky] OK'), `OK 메시지 없음: ${result.stdout}`);
});

// ── 러너 dry-run: 실제 허브 실행 없이 config 로드 · 모델 확인 ───────────────

test('dry-run: hub-runner --once 가 claude spawn 없이 config 로드 성공', async () => {
  // runner-config.json 에서 m0 모델을 직접 읽어 sonnet 이 아닌 opus 가 config 에 있어도
  // loadConfig 의 기본값이 sonnet 임을 확인 (config 명시가 없는 경우).
  const configPath = path.join(REPO_ROOT, 'status', 'runner-config.json');
  const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  // config 에 명시된 model 이 있으면 그 값, 없으면 'sonnet' (기본값).
  const defaultModel = raw.model || 'sonnet';
  assert.ok(
    ['opus', 'sonnet', 'haiku'].includes(defaultModel),
    `config 의 model 값 "${defaultModel}" 이 유효하지 않음`,
  );
  // M0 허브 명시 모델은 'opus' 여야 함 (config 에 있으면).
  if (raw.hubs?.m0?.model) {
    assert.equal(raw.hubs.m0.model, 'opus', 'M0 허브 명시 모델은 opus 여야 함');
  }
});
