// scripts/test/self-update-bundle.test.mjs — M1-1225-A
// 러너가 불러 쓰는 scripts/lib 만 바뀐 머지도 자기 갱신이 알아채는지 · 깨진 lib 는 preflight 가 막는지.
// 실 ~/.hub-runner · 실 relay 는 건드리지 않는다 (임시 HOME · 임시 git 저장소).
// 실행: node --test scripts/test/self-update-bundle.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'su-bundle-'));
process.env.HOME = path.join(TMP, 'home');
fs.mkdirSync(process.env.HOME);
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const su = await import('../lib/self-update.mjs');
const runner = await import('../hub-runner-v8.11.mjs');
const { detectUpdate, runPreflight, sha256File, writeBlockedEvent } = su;

let seq = 0;
function makeRepo() {
  const root = path.join(TMP, `repo-${++seq}`);
  const write = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  const git = (...a) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', '-C', root, ...a], { stdio: 'pipe' }).toString().trim();
  write('scripts/hub-runner-install.sh', 'TARGET_RUNNER="${TARGET:-hub-runner-v9.mjs}"\n');
  write('scripts/hub-runner-v9.mjs', "import { readFileSync } from 'node:fs';\nimport {\n  a,\n} from './lib/a.mjs';\nif (process.argv[2] === '--selftest-x') console.log('OK', a, typeof readFileSync);\n");
  write('scripts/lib/a.mjs', "export { b as a } from './b.mjs';\n");
  write('scripts/lib/b.mjs', 'export const b = 1;\n');
  write('scripts/lib/unused.mjs', 'export const u = 1;\n');
  execFileSync('git', ['init', '-q', '-b', 'main', root]);
  // 커밋하고 origin/main 을 그 커밋으로 (가짜 ref).
  const land = () => { git('add', '-A'); git('commit', '-qm', 'x'); git('update-ref', 'refs/remotes/origin/main', 'HEAD'); };
  land();
  const runner = path.join(root, 'scripts', 'hub-runner-v9.mjs');
  return { root, write, git, land, runner, bootSha: sha256File(runner) };
}

test('재현: 본체 해시만 넘기면(옛 방식) lib 만 바뀐 머지는 up-to-date', () => {
  const r = makeRepo();
  r.write('scripts/lib/b.mjs', 'export const b = 2;\n');
  r.land();
  const d = detectUpdate({ repoRoot: r.root, selfScriptPath: r.runner, selfBootSha: r.bootSha });
  assert.equal(d.changed, false);
  assert.equal(d.reason, 'up-to-date');
});

const boot = (r) => su.bundleFromDisk({ repoRoot: r.root, targetName: 'hub-runner-v9.mjs' });
const detect = (r, b) => detectUpdate({ repoRoot: r.root, selfScriptPath: r.runner, selfBootSha: r.bootSha, selfBootBundle: b });

test('묶음: 재귀로 불러 쓰는 lib 만 바뀌어도 감지 · 안 쓰는 파일은 무시', () => {
  const r = makeRepo();
  const b = boot(r);
  assert.deepEqual([...b.files.keys()].sort(), ['scripts/hub-runner-v9.mjs', 'scripts/lib/a.mjs', 'scripts/lib/b.mjs']);
  assert.equal(detect(r, b).changed, false);

  r.write('scripts/lib/unused.mjs', 'export const u = 2;\n');
  r.land();
  assert.equal(detect(r, b).reason, 'up-to-date');

  r.write('scripts/lib/b.mjs', 'export const b = 2;\n');
  r.land();
  const d = detect(r, b);
  assert.equal(d.changed, true);
  assert.equal(d.bytesDiffer, false);
  assert.equal(d.libsDiffer, true);
  assert.deepEqual(d.changedFiles, ['scripts/lib/b.mjs']);
  assert.equal(d.diskReady, true);
  assert.notEqual(d.originSha, b.sha);
  // 다시 뜬 뒤에는 조용하다 (재기동 반복 없음).
  assert.equal(detect(r, boot(r)).changed, false);
});

test('디스크가 origin 을 아직 못 받았으면 diskReady=false (옛 코드로 다시 뜨는 반복 방지)', () => {
  const r = makeRepo();
  const b = boot(r);
  r.write('scripts/lib/b.mjs', 'export const b = 2;\n');
  r.land();
  r.write('scripts/lib/b.mjs', 'export const b = 1;\n');
  const d = detect(r, b);
  assert.equal(d.changed, true);
  assert.equal(d.diskReady, false);
});

test('lib 만 다시 고치면 originSha 도 바뀐다 (막힌 sha 가 다음 수리를 막지 않음)', () => {
  const r = makeRepo();
  const b = boot(r);
  r.write('scripts/lib/b.mjs', 'export const b = ;\n');
  r.land();
  const bad = detect(r, b).originSha;
  r.write('scripts/lib/b.mjs', 'export const b = 3;\n');
  r.land();
  assert.notEqual(detect(r, b).originSha, bad);
});

test('실제 러너 본체: import 하는 상대 경로가 빠짐없이 묶음에 있고 모두 있는 파일', () => {
  const b = su.bundleFromDisk({ repoRoot: path.join(SCRIPTS, '..'), targetName: 'hub-runner-v8.11.mjs' });
  assert.deepEqual([...b.files].filter(([, h]) => h === 'missing'), []);
  // 느슨한 다른 규칙으로 한 번 더 뽑아 비교 — 규칙이 놓친 import 꼴이 생기면 빨강.
  for (const f of b.files.keys()) {
    const src = fs.readFileSync(path.join(SCRIPTS, '..', f), 'utf8');
    for (const [, rel] of src.matchAll(/^(?!\s*\/\/).*\bfrom '(\.{1,2}\/[^']+)';$/gm)) {
      assert.ok(b.files.has(path.posix.join(path.posix.dirname(f), rel)), `${f} → ${rel}`);
    }
  }
  assert.ok(b.files.has('scripts/lib/ci-health.mjs'));
});

test('preflight: 문법이 깨진 lib · 없는 lib 를 막고 blocked event 를 남긴다', () => {
  const run = (r) => runPreflight({ nodeBin: process.execPath, runnerScriptAbs: r.runner, selftests: ['--selftest-x'] });
  const ok = makeRepo();
  assert.equal(run(ok).ok, true);
  const broken = makeRepo();
  broken.write('scripts/lib/b.mjs', 'export const b = ;\n');
  const gone = makeRepo();
  fs.rmSync(path.join(gone.root, 'scripts/lib/b.mjs'));
  for (const r of [broken, gone]) {
    const pre = run(r);
    assert.equal(pre.ok, false);
    assert.match(pre.log[0], /node --check .* status=0/); // 본체 문법 검사만으로는 못 잡는다
    assert.equal(pre.stage, 'selftest:--selftest-x'); // 시동 import 에서 잡힌다
    assert.equal(runner.isTransientPreflightFailure(pre), false); // 일시 실패로 오인하지 않음
    const f = writeBlockedEvent({ relayRoot: r.root, runnerVersion: 'v', reason: `preflight 실패 · stage=${pre.stage}`, preflightLog: pre.log, originTargetName: 't', originSha: 's' });
    assert.match(path.basename(f), /^runner-selfupdate-blocked-/);
    assert.match(fs.readFileSync(f, 'utf8'), /stage=selftest:--selftest-x/);
  }
});

// ── claim push 경보 해제 ──────────────────────────────────────────────────────
test('claim push 경보: 실패한 claim 이나 그 뒤 claim 이 origin 에 있으면 해제 (state 무관)', () => {
  const alert = { id: 'M2-1-A', state: 'started', at: '2026-12-24T14:05:20Z', claim_at: '2026-12-24T14:05:10Z' };
  const r = (a, c) => runner.isClaimPushAlertResolved(a, c);
  for (const state of ['started', 'blocked', 'done']) assert.equal(r(alert, { id: 'M2-1-A', state, at: '2026-12-24T14:06:19Z' }), true);
  assert.equal(r(alert, { id: 'M2-1-A', state: 'started', at: '2026-12-24T14:05:10Z' }), true, '실패한 그 claim 이 나중에 올라감');
  assert.equal(r(alert, { id: 'M2-1-A', state: 'issued', at: '2026-12-24T13:00:00Z' }), false, '실패 전부터 있던 옛 claim');
  assert.equal(r(alert, { id: 'M2-1-B', state: 'done', at: '2026-12-24T14:06:19Z' }), false);
  const { claim_at, ...old } = alert;
  assert.equal(r(old, { id: 'M2-1-A', state: 'blocked', at: '2026-12-24T14:06:19Z' }), true, 'claim_at 없는 옛 경보');
});

test('claim push 경보 파일: 해결되면 지우고 · origin 에 없으면 남긴다', () => {
  const home = fs.mkdtempSync(path.join(TMP, 'rh-'));
  const f = path.join(home, 'claim-push-failed.json');
  const clear = (read) => runner.clearResolvedClaimPushAlert({ runnerHome: home, readOriginClaim: read });
  assert.equal(clear(() => assert.fail('경보가 없으면 git 을 부르지 않는다')), false);
  fs.writeFileSync(f, JSON.stringify({ id: 'M2-1-A', at: '2026-12-24T14:05:20Z' }));
  assert.equal(clear(() => { throw new Error('origin 에 없음'); }), false);
  assert.ok(fs.existsSync(f));
  assert.equal(clear(() => '{"id":"M2-1-A","state":"blocked","at":"2026-12-24T14:06:19Z"}'), true);
  assert.equal(fs.existsSync(f), false);
});
