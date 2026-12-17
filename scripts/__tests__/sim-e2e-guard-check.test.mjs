// M3-1217-X · sim-e2e 워크플로의 막는 설정 5가지 점검이 진짜 파일에서 초록이고, 한 줄 빼면 빨강인지.
// 실행: node --test scripts/__tests__/sim-e2e-guard-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { checkWorkflow, DEFAULT_WORKFLOW } from '../sim-e2e-guard-check.mjs';

const REAL = fs.readFileSync(DEFAULT_WORKFLOW, 'utf8');
const failed = (text) => checkWorkflow(text).results.filter((r) => !r.ok).map((r) => r.id);
const swap = (from, to) => {
  assert.ok(REAL.includes(from), `원본에 없음: ${from}`);
  return REAL.replace(from, to);
};

test('진짜 워크플로는 5/5 · 경고 없음', () => {
  const { results, warnings } = checkWorkflow(REAL);
  assert.equal(results.length, 5);
  assert.deepEqual(failed(REAL), []);
  assert.deepEqual(warnings, []);
});

test('① 같은 저장소 가드를 빼면 빨강', () => {
  assert.deepEqual(failed(swap(' && github.event.pull_request.head.repo.full_name == github.repository', '')), [1]);
});

test('① 가드가 pull_request 갈래 밖(|| 로 따로)에 있으면 빨강', () => {
  const t = swap("(github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository",
    "github.event.pull_request.head.repo.full_name == github.repository || (github.event_name == 'pull_request'");
  assert.deepEqual(failed(t), [1]);
});

test('② pull_request_target 을 넣으면 빨강 (주석 속 낱말은 괜찮음)', () => {
  assert.deepEqual(failed(swap('  workflow_dispatch:\n', '  workflow_dispatch:\n  pull_request_target:\n')), [2]);
  assert.ok(REAL.includes('pull_request_target'), '설명 주석에 낱말이 있어도 통과해야 한다');
});

test('③ 쓰기 권한 · 잡 단위 권한 · secrets 참조는 빨강', () => {
  assert.deepEqual(failed(swap('permissions:\n  contents: read\n', 'permissions:\n  contents: write\n')), [3]);
  assert.deepEqual(failed(swap('permissions:\n  contents: read\n', 'permissions: write-all\n')), [3]);
  assert.deepEqual(failed(swap('    timeout-minutes: 40\n', '    timeout-minutes: 40\n    permissions:\n      contents: write\n')), [3]);
  assert.deepEqual(failed(swap("PLAYWRIGHT_VERSION: '1.65.0'", "PLAYWRIGHT_VERSION: ${{ secrets.GH_TOKEN }}")), [3]);
});

test('④ runs-on 이 sim-e2e 라벨이 아니면 빨강', () => {
  assert.deepEqual(failed(swap('runs-on: [self-hosted, sim-e2e]', 'runs-on: [self-hosted]')), [4]);
  assert.deepEqual(failed(swap('runs-on: [self-hosted, sim-e2e]', 'runs-on: ubuntu-latest')), [4]);
});

test('⑤ 8094/8095 를 쓰거나 포트 가드를 빼면 빨강', () => {
  assert.deepEqual(failed(swap("SIM_E2E_APP: meros-pos-cd", "SIM_E2E_APP: meros-pos-cd\n      SIM_PORT: '8095'")), [5]);
  assert.deepEqual(failed(swap("SIM_E2E_FORBIDDEN_PORTS: '8094 8095'", "SIM_E2E_FORBIDDEN_PORTS: '8094'")), [5]);
  assert.deepEqual(failed(swap('- name: 포트 가드', '- name: 포트 살핌')), [5]);
});

test('덤: pull_request 갈래가 SIM_E2E_ENABLED 로 안 꺼져 있으면 경고', () => {
  const { warnings } = checkWorkflow(swap(" && vars.SIM_E2E_ENABLED == '1'", ''));
  assert.equal(warnings.length, 1);
});

test('명령줄: 진짜 파일 종료 0 · 망가뜨린 파일 종료 1', (t) => {
  const out = execFileSync('node', ['scripts/sim-e2e-guard-check.mjs'], { encoding: 'utf8' });
  assert.match(out, /가드 점검 5\/5/);
  const dir = fs.mkdtempSync(`${process.env.TMPDIR ?? '/tmp'}/sim-e2e-guard-`);
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const bad = `${dir}/bad.yml`;
  fs.writeFileSync(bad, swap(' && github.event.pull_request.head.repo.full_name == github.repository', ''));
  assert.throws(() => execFileSync('node', ['scripts/sim-e2e-guard-check.mjs', bad], { encoding: 'utf8' }), (e) => e.status === 1 && /4\/5/.test(e.stdout));
});
