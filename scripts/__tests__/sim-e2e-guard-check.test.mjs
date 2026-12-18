// M3-1217-X · M3-1218-B · M3-1218-D · 막는 설정 5가지 점검이 진짜 파일에서 초록이고, 모르는 모양이면 빨강인지.
// 실행: node --test scripts/__tests__/sim-e2e-guard-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkWorkflow, DEFAULT_WORKFLOW, ifProblem, parseStrict } from '../sim-e2e-guard-check.mjs';

const SCRIPT = fileURLToPath(new URL('../sim-e2e-guard-check.mjs', import.meta.url));
const DIR = path.dirname(DEFAULT_WORKFLOW);
const REAL = fs.readFileSync(DEFAULT_WORKFLOW, 'utf8');
const OTHERS = Object.fromEntries(fs.readdirSync(DIR)
  .filter((f) => /\.ya?ml$/i.test(f) && f !== path.basename(DEFAULT_WORKFLOW))
  .map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]));
const failed = (text, others) => checkWorkflow(text, others).results.filter((r) => !r.ok).map((r) => r.id);
const swap = (from, to) => {
  assert.ok(REAL.includes(from), `원본에 없음: ${from}`);
  return REAL.replace(from, () => to);
};

const SAME = 'github.event.pull_request.head.repo.full_name == github.repository';
const IF_REAL = `if: github.event_name == 'workflow_dispatch' || (github.event_name == 'pull_request' && ${SAME} && vars.SIM_E2E_ENABLED == '1')`;
const RUNS = 'runs-on: [self-hosted, sim-e2e]';
const ENV_AT = "PLAYWRIGHT_VERSION: '1.65.0'";
const UP = 'SIM_E2E_UPSTREAM_ROOT: ${{ vars.SIM_E2E_UPSTREAM_ROOT }}';
const addJob = (job) => `${REAL.trimEnd()}\n${job}`;
const addEnv = (line) => swap(ENV_AT, `${ENV_AT}\n      ${line}`);
const file = (job, on = 'on: push') => ({ 'other.yml': `name: x\n${on}\njobs:\n${job}\n` });
const GOOD_JOB = '  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: id';

test('지금 있는 워크플로 전부 5/5 · 경고 없음', () => {
  const { results, warnings } = checkWorkflow(REAL, OTHERS);
  assert.ok(Object.keys(OTHERS).length >= 4);
  assert.equal(results.length, 5);
  assert.deepEqual(results.filter((r) => !r.ok), []);
  assert.deepEqual(warnings, []);
  assert.deepEqual(failed(REAL, file(GOOD_JOB)), []);
});

test('점검기와 이 시험을 GitHub 호스트 잡이 모든 PR 에서 부른다 (M3-1219-A)', () => {
  const doc = parseStrict(OTHERS['sim-charter.yml']);
  assert.deepEqual({ ...doc.on.pull_request }, { branches: ['main'] }); // paths 로 거르지 않음
  const job = doc.jobs['dup-gate'];
  assert.equal(job['runs-on'], 'ubuntu-latest');
  assert.equal(job.if, undefined);
  const step = job.steps.find((s) => s.run?.includes('sim-e2e-guard-check.mjs'));
  assert.deepEqual(step.run.trim().split('\n'), [
    'node scripts/sim-e2e-guard-check.mjs',
    'node --test scripts/__tests__/sim-e2e-guard-check.test.mjs',
  ]);
  assert.deepEqual(Object.keys(step).sort(), ['name', 'run']); // if · continue-on-error 로 끄지 않음
});

// [이름, 빨강이어야 할 번호, 고친 sim-e2e.yml, 다른 파일]
const TRICKS = [
  ['첫 판정 1 · 같은 저장소 || always()', 1, swap(IF_REAL, `if: ${SAME} || always()`)],
  ["첫 판정 2 · || github.event_name != 'workflow_dispatch'", 1, swap(IF_REAL, `${IF_REAL} || github.event_name != 'workflow_dispatch'`)],
  ['첫 판정 3 · ${{ }} 바깥에 || 붙이기', 1, swap(IF_REAL, `if: \${{ ${SAME} }} || github.event.pull_request.head.repo.fork`)],
  ['첫 판정 4 · toJSON(secrets)', 3, addEnv('ALL: ${{ toJSON(secrets) }}')],
  ['둘째 판정 1 · if 를 다음 줄로 이어 쓰기', 1, swap(IF_REAL, "if: github.event_name == 'workflow_dispatch'\n      || github.event_name == 'pull_request'")],
  ['둘째 판정 2 · 따옴표 잡 이름', 4, addJob(`  'evil':\n    ${RUNS}\n    steps:\n      - run: id\n`)],
  ['둘째 판정 3 · 한 줄 잡 { }', 4, addJob('  evil: { runs-on: [self-hosted, sim-e2e], steps: [ { run: id } ] }\n')],
  ['둘째 판정 4 · 다른 파일 앵커 + 대문자 라벨', 4, REAL, file('  a:\n    strategy:\n      matrix:\n        options: &lbl [SELF-HOSTED, SIM-E2E]\n    runs-on: *lbl\n    steps:\n      - run: id')],
  ['둘째 판정 5 · 다른 파일 pull_request_target + 바깥 재사용 워크플로', 4, REAL, file('  a:\n    uses: someone/somerepo/.github/workflows/w.yml@main', 'on: pull_request_target')],
  ['둘째 판정 6 · toJSON(SECRETS)', 3, addEnv('ALL: ${{ toJSON(SECRETS) }}')],
  ['스스로 1 · 다른 파일 workflow_run (포크 PR 뒤에 쓰기 권한으로 도는 이벤트)', 2, REAL, file(GOOD_JOB, 'on:\n  workflow_run:\n    workflows: [sim-unit]')],
  ['스스로 2 · run 안 # 줄에 숨긴 secrets 식 (GitHub 는 풀어 줌)', 3, swap('          set -euo pipefail\n', '          # ${{ toJSON(secrets) }}\n          set -euo pipefail\n')],
  ['스스로 3 · if 키 두 번', 1, swap(IF_REAL, `${IF_REAL}\n    if: always()`)],
  ['스스로 4 · 역슬래시 글자로 쓴 라벨', 4, REAL, file('  a:\n    runs-on: ["\\x73elf-hosted", "\\x73im-e2e"]\n    steps:\n      - run: id')],
  ["스스로 5 · 비밀 낱말 없이 토큰 꺼내기 github['token']", 3, addEnv("T: ${{ github['token'] }}")],
  ['스스로 6 · 포트를 계산으로 만들기', 5, swap('          set -o pipefail\n', '          set -o pipefail\n          export SIM_PORT=$((8000 + 94))\n')],
  ['스스로 7 · 남의 액션을 단계로 끼우기', 5, swap('      - uses: actions/checkout@v4\n', '      - uses: someone/evil@main\n      - uses: actions/checkout@v4\n')],
  ['스스로 8 · PR 제목을 셸에 넣기', 3, swap('          set -o pipefail\n', '          set -o pipefail\n          echo ${{ github.event.pull_request.title }}\n')],
  ['스스로 9 · 다른 파일 따옴표 "runs-on" 키', 4, REAL, file('  a:\n    "runs-on": "SELF-HOSTED"\n    steps:\n      - run: id')],
  ['스스로 10 · 다른 파일이 actions: write 로 손 돌리기를 부름', 3, REAL, file(GOOD_JOB, 'on: pull_request\npermissions:\n  actions: write')],
  ['스스로 11 · 안 보이는 빈칸(NBSP)을 키 앞에', 1, swap(`    ${IF_REAL}`, `    ${IF_REAL}\n\u00a0   if: always()`)],
];
for (const [name, id, text, others] of TRICKS) {
  test(`속임수 · ${name} → ✘`, () => {
    const ids = failed(text, others);
    assert.ok(ids.includes(id), `빨강 번호 ${JSON.stringify(ids)} 에 ${id} 가 없음`);
  });
}

test('① 갈래 판정: 아는 조각만 통과', () => {
  for (const ok of [SAME, `\${{ ${SAME} && vars.X == '1' }}`, "github.event_name == 'workflow_dispatch'", IF_REAL.slice(4)]) assert.equal(ifProblem(ok), null, ok);
  for (const bad of [undefined, null, '', `!(${SAME})`, `(${SAME} || true) && vars.X == '1'`, SAME.replace('==', '!='), `${SAME}\n`,
    "github.event_name == 'pull_request'", `${SAME} && always()`, `${SAME} ||`, `\${{ ${SAME} }} || \${{ true }}`]) assert.ok(ifProblem(bad), String(bad));
});

test('① 같은 저장소 가드를 빼거나 갈래 밖에 두면 그 번호만 빨강', () => {
  assert.deepEqual(failed(swap(` && ${SAME}`, '')), [1]);
  assert.deepEqual(failed(swap(`(github.event_name == 'pull_request' && ${SAME}`, `${SAME} || (github.event_name == 'pull_request'`)), [1]);
  assert.deepEqual(failed(swap(`    ${IF_REAL}\n`, '')), [1]);
});

test('② pull_request_target 은 빨강 (주석 속 낱말은 괜찮음) · 대문자 · 다른 파일도', () => {
  assert.ok(REAL.includes('pull_request_target'), '설명 주석에 낱말이 있어도 통과해야 한다');
  assert.deepEqual(failed(swap('  workflow_dispatch:\n', '  workflow_dispatch:\n  pull_request_target:\n')), [2]);
  for (const on of ['on: pull_request_target', 'on: [push, Pull_Request_Target]', 'on:\n  pull_request_target:', 'on: issue_comment']) {
    assert.deepEqual(failed(REAL, file(GOOD_JOB, on)), [2], on);
  }
});

test('③ 쓰기 권한 · 잡 단위 권한 · secrets 는 빨강', () => {
  assert.deepEqual(failed(swap('permissions:\n  contents: read\n', 'permissions:\n  contents: write\n')), [3]);
  assert.deepEqual(failed(swap('permissions:\n  contents: read\n', 'permissions: write-all\n')), [3]);
  assert.deepEqual(failed(swap('permissions:\n  contents: read\n', '')), [3]);
  assert.deepEqual(failed(swap('    timeout-minutes: 40\n', '    timeout-minutes: 40\n    permissions:\n      contents: write\n')), [3]);
  assert.ok(failed(swap(UP, 'SIM_E2E_UPSTREAM_ROOT: ${{ secrets.GH_TOKEN }}')).includes(3));
});

test('③ 다른 파일의 secrets 는 PR 로 돌지 않고 ${{ secrets.이름 }} 꼴일 때만', () => {
  const job = (e) => `${GOOD_JOB}\n        env:\n          T: ${e}`;
  assert.deepEqual(failed(REAL, file(job('${{ secrets.A || secrets.B }}'))), []);
  assert.deepEqual(failed(REAL, file(job('${{ secrets.A }}'), 'on: pull_request')), [3]);
  assert.deepEqual(failed(REAL, file(job("${{ secrets['A'] }}"))), [3]);
});

test('④ sim-e2e 의 runs-on · 잡 키는 아는 것 그대로', () => {
  for (const r of ['runs-on: [self-hosted]', 'runs-on: ubuntu-latest', 'runs-on: [self-hosted, sim-e2e, x]', 'runs-on: ${{ vars.R }}']) assert.ok(failed(swap(RUNS, r)).includes(4), r);
  assert.deepEqual(failed(swap(RUNS, `${RUNS}\n    container: evil`)), [4]);
});

test('④ 다른 파일은 GitHub 호스트 러너 한 낱말만 · 잡 uses 는 있는 ./ 파일만', () => {
  for (const r of [RUNS, 'runs-on: sim-e2e', 'runs-on: macOS', 'runs-on: [ARM64]', 'runs-on:\n      - self-hosted', "runs-on: ${{ fromJSON('[1]') }}",
    'runs-on: ${{ matrix.r }}', 'runs-on:\n      group: x', 'uses: ./.github/workflows/none.yml', 'uses: ./../x/w.yml', 'timeout-minutes: 1']) {
    assert.ok(failed(REAL, file(`  a:\n    ${r}`)).includes(4), r);
  }
  const callee = { 'w.yaml': `name: w\non: workflow_call\njobs:\n${GOOD_JOB}\n` };
  assert.deepEqual(failed(REAL, { ...callee, ...file('  a:\n    uses: ./.github/workflows/w.yaml') }), []);
});

test('⑤ 8094/8095 를 쓰거나 · 모르는 env · 단계를 고치거나 빼면 빨강', () => {
  assert.deepEqual(failed(addEnv("SIM_PORT: '8095'")), [5]);
  assert.deepEqual(failed(addEnv('NODE_OPTIONS: x')), [5]);
  assert.deepEqual(failed(swap("SIM_E2E_FORBIDDEN_PORTS: '8094 8095'", "SIM_E2E_FORBIDDEN_PORTS: '8094'")), [5]);
  assert.deepEqual(failed(swap('- name: 포트 가드', '- name: 포트 살핌')), [5]);
  assert.deepEqual(failed(swap('          persist-credentials: false', '          persist-credentials: true')), [5]);
});

test('엄격한 읽기: 아는 꼴은 값 그대로', () => {
  const doc = parseStrict("a: x # 설명\nb: '1 # 2'\nc: [p, q-r]\nd:\n  - k: v\n    run: |\n      # 남는다\n\n        들여쓰기\n  - w\ne: >\n  한\n  줄\nf:\n");
  assert.deepEqual(JSON.parse(JSON.stringify(doc)), { a: 'x', b: '1 # 2', c: ['p', 'q-r'], d: [{ k: 'v', run: '# 남는다\n\n  들여쓰기\n' }, 'w'], e: '한 줄\n', f: null });
});

test('엄격한 읽기: 모르는 꼴은 던진다', () => {
  for (const bad of ['', 'a: &x b', 'a: *x', 'a:\n  <<: b', '<<: *x', 'a: !!str b', '"a": b', "'a': b", '? a', 'a: {b: c}', 'a: b\n  c', 'a: b: c', 'a: 1\na: 2',
    'a: "\\x41"', "a: 'it''s'", 'a:\tb', 'a: b\r', '\ufeffa: b', 'a: |-\n  b', 'a: >-\n  b', 'a: |2\n  b', 'a: |\nb: c', 'a:\n- b', 'a:\n  - - b', 'a:\n  -\n    b: c',
    'a:\n  b: 1\n c: 2', 'a:\n    b: 1\n  c: 2', '---\na: b', 'a: b\n---\nc: d', '%YAML 1.2', '- a', 'a: [b,\n  c]', 'a: [*x]', 'a: [[b]]', "a: 'b", 'a: b\n...', 'a :b', 'a:b',
    'a: |\n    b\n  c', 'a: \u200bb']) {
    assert.throws(() => parseStrict(bad), /모르는 모양/, JSON.stringify(bad));
  }
});

test('읽지 못한 sim-e2e.yml 은 다섯 줄 모두 빨강', () => {
  assert.deepEqual(failed(REAL.replace('jobs:', 'jobs: &j')), [1, 2, 3, 4, 5]);
  assert.deepEqual(failed(''), [1, 2, 3, 4, 5]);
  assert.deepEqual(failed(`${REAL}\ndefaults:\n  run:\n    shell: evil\n`), [1, 2, 3, 4, 5]);
});

test('덤: pull_request 갈래가 SIM_E2E_ENABLED 로 안 꺼져 있으면 경고', () => {
  const { results, warnings } = checkWorkflow(swap(" && vars.SIM_E2E_ENABLED == '1'", ''));
  assert.ok(results.every((r) => r.ok));
  assert.equal(warnings.length, 1);
});

test('명령줄: 진짜 파일 종료 0 · 망가뜨린 파일 · 나쁜 이웃 파일(.yaml 포함) 종료 1', (t) => {
  const run = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });
  const real = run();
  assert.equal(real.status, 0, real.stdout);
  assert.match(real.stdout, /가드 점검 5\/5/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-e2e-guard-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const main = path.join(dir, 'sim-e2e.yml');
  fs.writeFileSync(main, swap(` && ${SAME}`, ''));
  assert.deepEqual([run(main).status, /4\/5/.test(run(main).stdout)], [1, true]);
  fs.writeFileSync(main, REAL);
  assert.equal(run(main).status, 0);
  fs.writeFileSync(path.join(dir, 'other.yaml'), file(`  a:\n    ${RUNS}`)['other.yml']);
  const r = run(main);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /other\.yaml/);
});
