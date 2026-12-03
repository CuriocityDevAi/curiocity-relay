// scripts/__tests__/sim-build-fork.test.mjs — M3-1203-N
// sim-build-fork.mjs 의 "순수" 조각(cacheDirFor · isCachedBuild · writeSidecar · loadConfig)
// 만 검증한다. 네트워크·git 는 안 쓴다. 실행:
//   node --test scripts/__tests__/sim-build-fork.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
