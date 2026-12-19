// M1-1219-W (U7) · --sha <레인>=<sha>: 레인 수와 상관없이 레인마다 커밋을 고정한다. 틀린 값은 조용히 넘어가지 않고 멈춘다.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from '../run.mjs';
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
  assert.throws(() => pinShas({ id: 'plain' }), /plain 는 재생할 수 없음/);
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
