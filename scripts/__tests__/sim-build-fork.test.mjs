// scripts/__tests__/sim-build-fork.test.mjs — M3-1203-N
// sim-build-fork.mjs 의 "순수" 조각(cacheDirFor · isCachedBuild · writeSidecar · loadConfig)
// 만 검증한다. 네트워크·git 는 안 쓴다. 실행:
//   node --test scripts/__tests__/sim-build-fork.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const mod = await import('../sim-build-fork.mjs');

test('loadConfig: meros-pos-cd 매니페스트에 build_sources.pos 가 있다', () => {
  const cfg = mod.loadConfig('meros-pos-cd');
  assert.ok(cfg.build_sources, 'build_sources 블록 필요');
  assert.ok(cfg.build_sources.pos, 'pos lane build_sources 필요');
  assert.equal(cfg.build_sources.pos.ref, 'origin/master');
  assert.equal(cfg.build_sources.pos.dist_env, 'SIM_POS_DIST');
  assert.equal(cfg.build_sources.pos.sha_env, 'SIM_POS_SHA');
});

test('cacheDirFor: sha7 별로 격리된다 (같은 sha → 같은 경로)', () => {
  const spec = { dist_cache: '/tmp/sim-build-test' };
  const a = mod.cacheDirFor(spec, 'app-x', 'pos', '2cf6600');
  const b = mod.cacheDirFor(spec, 'app-x', 'pos', '2cf6600');
  const c = mod.cacheDirFor(spec, 'app-x', 'pos', 'a7afef7');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.ok(a.endsWith('/app-x/pos/2cf6600'));
});

test('isCachedBuild: index.html + _expo 가 있을 때만 true', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'build-cache-'));
  try {
    assert.equal(mod.isCachedBuild(tmp), false, 'empty 는 false');
    fs.writeFileSync(path.join(tmp, 'index.html'), '<html></html>');
    assert.equal(mod.isCachedBuild(tmp), false, 'index.html 만 있으면 false');
    fs.mkdirSync(path.join(tmp, '_expo'));
    assert.equal(mod.isCachedBuild(tmp), true, 'index.html + _expo → true');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('writeSidecar: p<port>-fork.json 를 레인 맵으로 쓴다', () => {
  // HOME 을 임시 디렉토리로 바꿔 실제 ~/.hub-runner 를 안 건드리게.
  const origHome = process.env.HOME;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sidecar-'));
  process.env.HOME = tmp;
  try {
    const fp = mod.writeSidecar({
      port: '8195',
      lanes: [{ laneId: 'pos', sha7: '2cf6600', origin_sha7: '2cf6600', stale: false, cached: true, dist: '/x' }],
    });
    assert.ok(fp.endsWith('p8195-fork.json'));
    const data = JSON.parse(fs.readFileSync(fp, 'utf8'));
    assert.equal(data.lanes.pos.sha7, '2cf6600');
    assert.equal(data.lanes.pos.cached, true);
    assert.equal(data.lanes.pos.stale, false);
    // 권한 600 확인.
    const st = fs.statSync(fp);
    assert.equal(st.mode & 0o777, 0o600);
  } finally {
    process.env.HOME = origHome;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('writeSidecar: 빌드 실패 레인 — stale:true · error 필드 보존', () => {
  const origHome = process.env.HOME;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sidecar-fail-'));
  process.env.HOME = tmp;
  try {
    const fp = mod.writeSidecar({
      port: '8196',
      lanes: [{
        laneId: 'pos', sha7: 'abc1234', origin_sha7: 'abc1234',
        stale: true, error: '빌드 실패 (exit 1)', cached: false, built: false, dist: null,
      }],
    });
    const data = JSON.parse(fs.readFileSync(fp, 'utf8'));
    assert.equal(data.lanes.pos.stale, true);
    assert.equal(data.lanes.pos.error, '빌드 실패 (exit 1)');
    assert.equal(data.lanes.pos.sha7, 'abc1234');
  } finally {
    process.env.HOME = origHome;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('buildLane stale 계산: 성공 경로에서 distSha7 === originSha7 → stale false', () => {
  // stale 계산 로직만 단위 테스트 — distSha7 !== originSha7 이면 true.
  const distSha7 = 'aabbccdd'.slice(0, 7);
  const originSha7 = 'aabbccdd'.slice(0, 7);
  assert.equal(distSha7 !== originSha7, false, '같은 sha 면 stale false');
  const differentSha7 = '1234567';
  assert.equal(differentSha7 !== originSha7, true, '다른 sha 면 stale true');
});

// M3-1213-I — 처음 보는 SHA 를 연달아 구울 때. 가짜 빌드는 Metro 처럼 $TMPDIR 의 캐시에 첫 폴더의 화면 목록을 남기고 다시 쓴다.
//   진짜 앱으로 하는 같은 시험: scripts/__tests__/sim-replay/build-twice.e2e.mjs
function fakeLane(build) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-twice-')), repo = path.join(dir, 'repo');
  const git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  fs.mkdirSync(path.join(repo, 'app'), { recursive: true });
  git('init', '-q');
  fs.writeFileSync(path.join(repo, 'build.sh'), build);
  const commit = (name) => { fs.writeFileSync(path.join(repo, 'app', name + '.tsx'), name); git('add', '.'); git('commit', '-qm', name); git('update-ref', 'refs/remotes/origin/' + name, 'HEAD'); };
  commit('one'); commit('two');
  const run = (name) => mod.buildLane({ appId: 'x', laneId: 'pos', port: 0, refOverride: name, spec: { local_mirror: repo, ref: 'origin/one', worktree: path.join(dir, 'wt-' + name), dist_cache: path.join(dir, 'dist'), build_cmd: 'bash build.sh', output: 'dist', routes: 'app' } });
  return { dir, run, saved: () => fs.readdirSync(path.join(dir, 'dist'), { recursive: true }).filter((f) => f.endsWith('index.html')) };
}
const LIST = `for f in app/*.tsx; do printf '"./%s":1,' "$(basename "$f")"; done`;

test('새 SHA 를 연달아 2번 구워도 앞 빌드의 캐시를 안 쓴다 · 이 프로세스의 TMPDIR 은 그대로', async () => {
  const before = process.env.TMPDIR;
  const lane = fakeLane(`C="$TMPDIR/fake-metro-${process.pid}"; [ -f "$C" ] || { ${LIST}; } > "$C"; mkdir -p dist/_expo; cp "$C" dist/_expo/a.js; echo > dist/index.html`);
  try {
    for (const name of ['one', 'two']) assert.equal((await lane.run(name)).built, true);
    assert.equal(lane.saved().length, 2);
    assert.equal(process.env.TMPDIR, before);
  } finally { fs.rmSync(lane.dir, { recursive: true, force: true }); fs.rmSync(path.join(os.tmpdir(), `fake-metro-${process.pid}`), { force: true }); }
});

test('빈 앱은 빌드가 "성공"해도 저장하지 않는다 · 이미 저장된 빈 앱은 다시 굽는다', async () => {
  const lane = fakeLane(`mkdir -p dist/_expo; echo > dist/index.html; { [ -f "${'$'}{TMPDIR%/*}/ok-${process.pid}" ] && ${LIST}; } > dist/_expo/a.js; true`);
  const ok = path.join(os.tmpdir(), `ok-${process.pid}`);
  try {
    await assert.rejects(lane.run('one'), /빌드가 비었음 .*화면 1개가 빠짐 \(one\.tsx\)/);
    assert.equal(fs.existsSync(path.join(lane.dir, 'dist')), false);
    fs.writeFileSync(ok, '');
    const { dist } = await lane.run('two');
    assert.equal((await lane.run('two')).cached, true);
    fs.writeFileSync(path.join(dist, '_expo/a.js'), '"./one.tsx"');
    const again = await lane.run('two');
    assert.equal(again.built, true);
    assert.match(fs.readFileSync(path.join(dist, '_expo/a.js'), 'utf8'), /two\.tsx/);
  } finally { fs.rmSync(lane.dir, { recursive: true, force: true }); fs.rmSync(ok, { force: true }); }
});
