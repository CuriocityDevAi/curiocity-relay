// M0-1217-PB (설계심 범용화 U1): 채널 이관 스크립트 — dry-run 은 파일을 안 바꾼다 · --apply 는 커밋 1개 · 두 번 돌려도 같음 · _test 따로
// 실채널이 아니라 임시 bare 리포 + 임시 어댑터 목록(--apps-root)으로만 돈다.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../sim-channel-migrate-app.mjs');
const git = (args, cwd) => execFileSync('git', ['-c', 'init.defaultBranch=main', ...args], { cwd, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
let tmp, ch, apps;
const put = (rel, obj) => { fs.mkdirSync(path.dirname(path.join(ch, rel)), { recursive: true }); fs.writeFileSync(path.join(ch, rel), typeof obj === 'string' ? obj : JSON.stringify(obj)); };
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ch, rel), 'utf8'));
const has = (rel) => fs.existsSync(path.join(ch, rel));
const run = (...args) => {
  try { return { code: 0, out: execFileSync('node', [SCRIPT, '--dir', ch, '--apps-root', apps, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString() }; } catch (e) { return { code: e.status, out: String(e.stdout) + String(e.stderr) }; }
};
const snapshot = () => git(['status', '--porcelain', '--untracked-files=all'], ch) + '\n' + git(['rev-parse', 'HEAD'], ch) + '\n' + execFileSync('find', ['.', '-path', './.git', '-prune', '-o', '-type', 'f', '-print'], { cwd: ch }).toString().split('\n').sort().join('\n');

const A = 'BB-20261217-0100-aaaa', B = 'BB-20261217-0100-bbbb', F = 'FC-20261217-0100-ffff';
before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-app-'));
  ch = path.join(tmp, 'channel'); apps = path.join(tmp, 'apps');
  for (const [id, channel] of [['app-a', { legacy_flat: true }], ['app-b', undefined]]) {
    fs.mkdirSync(path.join(apps, id), { recursive: true });
    fs.writeFileSync(path.join(apps, id, 'sim.config.json'), JSON.stringify({ id, ...(channel ? { channel } : {}) }));
  }
  git(['init', '-q', '--bare', path.join(tmp, 'remote.git')], tmp);
  git(['clone', '-q', path.join(tmp, 'remote.git'), ch], tmp);
  git(['config', 'user.email', 't@t'], ch); git(['config', 'user.name', 'T'], ch);
  put(`bubbles/${A}.json`, { id: A, text: 'a' });
  put(`bubbles/${A}.v2.json`, { id: A, text: 'a2', revision: 2 });
  put(`bubbles/files/${A}/1-x.txt`, 'x');
  put(`bubbles/${B}.json`, { id: B, text: 'b', app_id: 'app-b' });
  put(`acks/${A}.json`, {});
  put(`acks/${B}.json`, {});
  put('paths/p1/path.json', { id: 'p1' });
  put('paths/p1/expected.json', { steps: [] });
  put('paths/p1/trace.jsonl', '{}\n');
  put('paths/pb/path.json', { id: 'pb', app_id: 'app-b' });
  put(`fails/${F}/case.json`, { id: F });
  put(`replies/${A}/1.json`, {});
  put('intake/_watch.json', { ok: true });
  put(`intake/${A}.json`, { id: A });
  put('paths/_test/pt/path.json', { id: 'pt' });
  put('bubbles/app-a/BB-20261217-0200-cccc.json', { id: 'BB-20261217-0200-cccc', text: '이미 새 자리 · app_id 없음' });
  git(['add', '-A'], ch); git(['commit', '-q', '-m', 'seed'], ch); git(['push', '-q', 'origin', 'HEAD:main'], ch);
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe('sim-channel-migrate-app (U1)', () => {
  it('dry-run(기본) 은 목록 · 개수만 내고 파일을 하나도 안 바꾼다', () => {
    const before = snapshot();
    const r = run('--app', 'app-a');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /옮길 것 8개 · app_id 채울 기록 6개 · 충돌 0개/);
    assert.match(r.out, /dry-run/);
    assert.match(r.out, new RegExp(`건너뜀 bubbles/${B}\\.json · 다른 앱\\(app-b\\)`));
    assert.match(r.out, /건너뜀 intake\/_watch\.json · 공용 파일/);
    assert.equal(snapshot(), before);
  });

  it('--apply = git mv + app_id 채움 + 커밋 1개 · push 안 함 · 다른 앱 · 공용 · _test 는 그대로', () => {
    const head = git(['rev-parse', 'HEAD'], ch);
    const r = run('--app', 'app-a', '--apply');
    assert.equal(r.code, 0, r.out);
    assert.equal(git(['rev-list', '--count', `${head}..HEAD`], ch), '1');
    assert.match(git(['log', '-1', '--format=%s'], ch), /^migrate: app-a 8개/);
    assert.equal(git(['rev-list', '--count', 'origin/main..HEAD'], ch), '1', 'push 했음');
    assert.equal(git(['status', '--porcelain'], ch), '');
    assert.equal(read(`bubbles/app-a/${A}.json`).app_id, 'app-a');
    assert.equal(read(`bubbles/app-a/${A}.v2.json`).app_id, 'app-a');
    assert.ok(has(`bubbles/app-a/files/${A}/1-x.txt`));
    assert.equal(read('paths/app-a/p1/path.json').app_id, 'app-a');
    assert.equal(read('paths/app-a/p1/expected.json').app_id, 'app-a');
    assert.ok(has('paths/app-a/p1/trace.jsonl'));
    assert.equal(read(`fails/app-a/${F}/case.json`).app_id, 'app-a');
    assert.ok(has(`acks/app-a/${A}.json`) && has(`replies/app-a/${A}/1.json`) && has(`intake/app-a/${A}.json`));
    assert.equal(read('bubbles/app-a/BB-20261217-0200-cccc.json').app_id, 'app-a');
    for (const stay of [`bubbles/${B}.json`, `acks/${B}.json`, 'paths/pb/path.json', 'intake/_watch.json', 'paths/_test/pt/path.json']) assert.ok(has(stay), stay);
    assert.ok(!has(`bubbles/${A}.json`) && !has('paths/p1'));
  });

  it('두 번 돌려도 같다 — 옮길 것 0 · 커밋 없음', () => {
    const head = git(['rev-parse', 'HEAD'], ch);
    const r = run('--app', 'app-a', '--apply');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /옮길 것 0개 · app_id 채울 기록 0개/);
    assert.equal(git(['rev-parse', 'HEAD'], ch), head);
  });

  it('--test 는 _test 만 따로 <종류>/<앱>/_test/ 로', () => {
    const r = run('--app', 'app-a', '--test', '--apply');
    assert.equal(r.code, 0, r.out);
    assert.equal(read('paths/app-a/_test/pt/path.json').app_id, 'app-a');
    assert.ok(!has('paths/_test/pt'));
    assert.match(run('--app', 'app-a', '--test', '--apply').out, /옮길 것 0개/);
  });

  it('legacy_flat 없는 앱은 app_id 가 있는 자기 기록만 · 충돌이면 아무것도 안 바꾸고 종료 2', () => {
    put('paths/app-b/pb/path.json', { id: 'pb', app_id: 'app-b' });
    git(['add', '-A'], ch); git(['commit', '-q', '-m', 'conflict seed'], ch);
    const before = snapshot();
    const r = run('--app', 'app-b', '--apply');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /충돌 paths\/pb → paths\/app-b\/pb/);
    assert.match(r.out, new RegExp(`옮김 bubbles/${B}\\.json → bubbles/app-b/${B}\\.json`));
    assert.equal(snapshot(), before);
  });

  it('설정에 없는 앱은 오류', () => {
    const r = run('--app', 'nope');
    assert.equal(r.code, 1);
    assert.match(r.out, /설정에 없는 어댑터: nope/);
  });
});
