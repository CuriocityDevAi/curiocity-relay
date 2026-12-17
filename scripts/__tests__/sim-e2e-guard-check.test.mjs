// M3-1217-X · M3-1218-B · sim-e2e 워크플로의 막는 설정 5가지 점검이 진짜 파일에서 초록이고, 한 줄 빼면 빨강인지.
// 실행: node --test scripts/__tests__/sim-e2e-guard-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { checkWorkflow, DEFAULT_WORKFLOW, ifProblem, runsOnEntries } from '../sim-e2e-guard-check.mjs';

const REAL = fs.readFileSync(DEFAULT_WORKFLOW, 'utf8');
const failed = (text, others) => checkWorkflow(text, others).results.filter((r) => !r.ok).map((r) => r.id);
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

const IF_REAL = "if: github.event_name == 'workflow_dispatch' || (github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository && vars.SIM_E2E_ENABLED == '1')";
const SAME = 'github.event.pull_request.head.repo.full_name == github.repository';

test('① 리뷰 속임수 1 — 같은 저장소 조건 || always() 는 빨강', () => {
  assert.deepEqual(failed(swap(IF_REAL, `if: ${SAME} || always()`)), [1]);
});

test("① 리뷰 속임수 2 — 끝에 || github.event_name != 'workflow_dispatch' 를 붙이면 빨강", () => {
  assert.deepEqual(failed(swap(IF_REAL, `${IF_REAL} || github.event_name != 'workflow_dispatch'`)), [1]);
});

test('① 리뷰 속임수 3 — ${{ }} 바깥에 || 를 붙이면 빨강', () => {
  assert.deepEqual(failed(swap(IF_REAL, `if: \${{ ${SAME} }} || github.event.pull_request.head.repo.fork`)), [1]);
});

test('③ 리뷰 속임수 4 — env 에 toJSON(secrets) 는 빨강', () => {
  assert.deepEqual(failed(swap("PLAYWRIGHT_VERSION: '1.65.0'", "PLAYWRIGHT_VERSION: '1.65.0'\n      ALL: ${{ toJSON(secrets) }}")), [3]);
});

test('① 갈래 판정: 부정 · 괄호 속 || · 여러 줄 if 는 빨강, 정상 꼴은 통과', () => {
  assert.equal(ifProblem(`    if: ${SAME}`), null);
  assert.equal(ifProblem(`    if: \${{ ${SAME} && vars.X == '1' }}`), null);
  assert.equal(ifProblem("    if: github.event_name == 'workflow_dispatch'"), null);
  assert.ok(ifProblem(`    if: !(${SAME})`));
  assert.ok(ifProblem(`    if: (${SAME} || true) && vars.X == '1'`));
  assert.ok(ifProblem(`    if: ${SAME.replace('==', '!=')}`));
  assert.ok(ifProblem('    if: >-'));
  assert.ok(ifProblem("    if: github.event_name == 'workflow_dispatch' || github.event_name == 'pull_request'"));
  assert.ok(ifProblem(undefined));
});

test('④ 다른 워크플로 파일이 이 러너 라벨을 쓰면 빨강 · ubuntu-latest 만이면 통과', () => {
  const ok = { 'ci.yml': 'jobs:\n  a:\n    runs-on: ubuntu-latest\n' };
  assert.deepEqual(failed(REAL, ok), []);
  for (const runsOn of ['runs-on: [self-hosted, sim-e2e]', 'runs-on: sim-e2e', 'runs-on: macOS', 'runs-on: [ARM64]',
    'runs-on:\n      - self-hosted\n      - sim-e2e', "runs-on: ${{ fromJSON('[\"self\"]') }}", 'runs-on:\n      group: x\n      labels: [sim-e2e]']) {
    assert.deepEqual(failed(REAL, { 'evil.yml': `jobs:\n  a:\n    ${runsOn}\n` }), [4], runsOn);
  }
});

test('runsOnEntries: 한 줄 · [..] · - 목록 · labels 꼴을 라벨로 읽는다', () => {
  assert.deepEqual(runsOnEntries(['    runs-on: [self-hosted, sim-e2e]'])[0].labels, ['self-hosted', 'sim-e2e']);
  assert.deepEqual(runsOnEntries(['    runs-on:', '      - a', '      - b', '    steps:'])[0].labels, ['a', 'b']);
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
  const good = `${dir}/sim-e2e.yml`;
  fs.writeFileSync(good, REAL);
  fs.rmSync(bad);
  fs.writeFileSync(`${dir}/other.yml`, 'jobs:\n  a:\n    runs-on: [self-hosted, sim-e2e]\n');
  assert.throws(() => execFileSync('node', ['scripts/sim-e2e-guard-check.mjs', good], { encoding: 'utf8' }), (e) => e.status === 1 && /other\.yml/.test(e.stdout));
});
