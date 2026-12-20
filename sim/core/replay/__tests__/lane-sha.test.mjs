// M1-1219-W (U7) · --sha <레인>=<sha>: 레인 수와 상관없이 레인마다 커밋을 고정한다. 틀린 값은 조용히 넘어가지 않고 멈춘다.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { needReplay, parseArgs } from '../run.mjs';
import { pinShas } from '../stack.mjs';
import { authEnv, fetchMirrors, mirrorPlan } from '../../../../scripts/sim-replay-mirrors.mjs';

let dir, old, tip, config;
const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-sha-'));
  const origin = path.join(dir, 'origin');
  git('init', '-q', '-b', 'main', origin);
  const commit = (m) => { git('-C', origin, 'commit', '-q', '--allow-empty', '-m', m); return git('-C', origin, 'rev-parse', 'HEAD'); };
  old = commit('one'); tip = commit('two');
  git('clone', '-q', origin, path.join(dir, 'mirror'));
  const lane = { repo: origin, local_mirror: path.join(dir, 'mirror'), ref: 'origin/main' };
  config = { id: 'three', replay: {}, build_sources: { aa: lane, bb: lane, cc: lane } };
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const args = (...a) => parseArgs(['--app', 'x', ...a]);

test('레인 3개: 적은 레인만 그 커밋 · 안 적은 레인은 예전처럼 지금 ref', () => {
  const { shas } = args('--sha', `bb=${old}`, '--sha', `cc=${old.slice(0, 8)}`);
  assert.deepEqual(pinShas(config, shas), { aa: tip, bb: old, cc: old });
  assert.deepEqual(pinShas(config), { aa: tip, bb: tip, cc: tip });
});

test('모르는 레인이면 아는 레인 이름을 대며 멈춘다 (조용히 main 을 시험하지 않는다)', () => {
  assert.throws(() => pinShas(config, { zz: old }), /모름: zz \(이 어댑터의 레인: aa · bb · cc\)/);
});

test('모양이 틀린 --sha · 같은 레인 두 번은 멈춘다', () => {
  for (const bad of ['aa', 'aa=', `=${old}`, 'aa=main', 'aa=123', `aa=${old}x`, `aa=${old}=1`]) assert.throws(() => args('--sha', bad), /--sha 는 <레인>=<SHA/, bad);
  assert.throws(() => args('--sha', `aa=${old}`, '--sha', `aa=${tip}`), /aa 레인이 두 번/);
});

test('재생 선언이 없는 어댑터는 무엇이 없는지 말하며 멈춘다', () => {
  assert.throws(() => needReplay({ id: 'plain' }), /plain 는 재생할 수 없음/);
  assert.throws(() => needReplay({ id: 'plain', build_sources: {} }), /plain 는 재생할 수 없음/);
  assert.throws(() => pinShas({ id: 'plain' }), /plain 는 커밋을 고정할 수 없음/);
  assert.throws(() => mirrorPlan({ id: 'plain' }, []), /plain 는 재생할 수 없음/);
});

test('빈 기계 준비: 레인 전부를 커밋 하나로 고정해 돌려준다 · 모르는 레인은 멈춘다', () => {
  const at = (n) => ({ ...config.build_sources.aa, local_mirror: `~/m-${n}` });
  const fresh = { ...config, build_sources: { aa: at('a'), bb: at('b'), cc: at('b') } };
  const lines = fetchMirrors(mirrorPlan(fresh, [`cc=${old}`], dir), { PATH: process.env.PATH, HOME: dir });
  assert.deepEqual(lines, [`aa=${tip}`, `bb=${tip}`, `cc=${old}`]);
  assert.throws(() => mirrorPlan(fresh, [`zz=${old}`]), /레인을 모름: zz/);
});

test('토큰은 github.com 에만 붙고 저장소 설정에 남지 않는다', () => {
  assert.deepEqual(authEnv(''), {});
  assert.equal(authEnv('t').GIT_CONFIG_KEY_0, 'http.https://github.com/.extraheader');
  fetchMirrors(mirrorPlan({ ...config, build_sources: { aa: { ...config.build_sources.aa, local_mirror: '~/tok' } } }, [], dir), { PATH: process.env.PATH, HOME: dir, SIM_REPO_TOKEN: 'sekret' });
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'tok/.git/config'), 'utf8'), /sekret|extraheader|c2Vrc/);
});

// build-twice.e2e.mjs(진짜 앱을 굽는 시험 · CI 에서 안 돈다)가 이렇게 부른다 — 그 약속만은 CI 에서 지킨다.
test('커밋 고정만 쓰는 쪽은 replay 선언 없이 build_sources 만으로 부를 수 있다', () => {
  assert.deepEqual(pinShas({ build_sources: { aa: config.build_sources.aa } }, { aa: old }), { aa: old });
});

test('shas 는 빈칸 · 쉼표 · 줄바꿈 어느 것으로 이어도 다 읽는다 · 못 읽는 조각은 멈춘다', () => {
  for (const sep of [' ', ',', '\n', ', ', '\r\n', '\n\n  ']) {
    const plan = mirrorPlan(config, [`aa=${old}${sep}bb=${tip}${sep}cc=${old}${sep}`, ''], dir);
    assert.deepEqual(plan.map((p) => p.want), [old, tip, old], JSON.stringify(sep));
  }
  assert.deepEqual(mirrorPlan(config, ['', ''], dir).map((p) => p.want), ['main', 'main', 'main']);
  for (const bad of [`aa=${old}\nbb`, `aa=${old}\nbb= ${tip}`, `aa=${old};bb=${tip}`, `aa=${old}\n# 메모`]) assert.throws(() => mirrorPlan(config, [bad], dir), /--sha 는 <레인>=<SHA/, bad);
  assert.throws(() => mirrorPlan(config, [`aa=${old}\naa=${tip}`], dir), /aa 레인이 두 번/);
  assert.throws(() => mirrorPlan(config, [`bb=${old.slice(0, 8)}`], dir), /40자로 적을 것: bb=/);
});

// 워크플로의 셸을 파일에서 그대로 꺼내 돌린다. 어댑터는 워크플로가 스스로 시험할 때 쓰는 견본이고, 저장소 주소만 git 설정으로 이 시험의 임시 저장소로 돌린다.
test('워크플로 "레인마다 앱 커밋 받기": 여러 줄을 다 읽고 · 틀린 입력은 늘 빨강 · 못 받으면 allow_not_run 대로', () => {
  const root = path.resolve(import.meta.dirname, '../../../..');
  const yml = fs.readFileSync(path.join(root, '.github/workflows/sim-replay-reusable.yml'), 'utf8');
  const step = yml.split('      - name: 레인마다 앱 커밋 받기\n')[1].split(/\n\n? {6}- /)[0];
  const shell = step.split('        run: |\n')[1].replace(/^ {10}/gm, '');
  const app = /\bAPP=([a-z0-9-]+) LANE=/.exec(yml)[1];
  const sources = JSON.parse(fs.readFileSync(path.join(root, 'sim/apps', app, 'sim.config.json'), 'utf8')).build_sources;
  const [one, two] = Object.keys(sources);
  let n = 0;
  const run = (shas, { allow = 'false', origin = path.join(dir, 'origin') } = {}) => {
    const tmp = path.join(dir, `step-${n++}`), out = path.join(tmp, 'out');
    fs.mkdirSync(tmp);
    fs.writeFileSync(out, '');
    fs.writeFileSync(path.join(tmp, '.gitconfig'), Object.values(sources).map((s) => `[url "${origin}"]\n\tinsteadOf = ${s.repo}\n`).join(''));
    const r = spawnSync('bash', ['-c', shell], { cwd: root, encoding: 'utf8', env: { PATH: `${path.dirname(process.execPath)}:${process.env.PATH}`, HOME: tmp, RUNNER_TEMP: tmp, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: path.join(tmp, 'sum'), APP: app, LANE: '', HEAD_SHA: tip, SHAS: shas, ALLOW_NOT_RUN: allow, SIM_REPO_TOKEN: '' } });
    return { code: r.status, out: fs.readFileSync(out, 'utf8'), pins: fs.readFileSync(path.join(tmp, 'sim-shas.txt'), 'utf8').trim().split('\n'), log: r.stdout + r.stderr };
  };
  const good = run(`${one}=${old}\n${two}=${old}\n`);
  assert.equal(good.code, 0, good.log);
  assert.deepEqual([good.pins.slice(0, 2), good.out], [[`${one}=${old}`, `${two}=${old}`], '']);
  const typo = run(`${one}=${old}\n${two}=main`, { allow: 'true' });
  assert.deepEqual([typo.code, typo.out], [1, ''], typo.log);
  for (const [allow, code] of [['true', 0], ['false', 2]]) {
    const lost = run(`${one}=${old}`, { allow, origin: path.join(dir, 'nowhere') });
    assert.deepEqual([lost.code, lost.out], [code, 'code=2\nresult=not-run\n'], lost.log);
  }
});
