// M0-1217-PB (설계심 범용화 U1): 채널 자리를 앱별로 — 쓰는 자리 스위치 · 두 자리 읽기 · app_id · 다른 앱 안 보임 · _test
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const git = (args, cwd) => execFileSync('git', ['-c', 'init.defaultBranch=main', ...args], { cwd, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
let remote, ch, m;
const at = (...p) => path.join(ch, ...p);
const write = (rel, obj) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), JSON.stringify(obj)); };
const read = (rel) => JSON.parse(fs.readFileSync(at(rel), 'utf8'));
const PATH = (id, extra = {}) => ({ pathId: id, pathJson: { id, name: id, status: 'approved', approved_at: '2026-12-17T00:00:00Z', ...extra }, traceSteps: [{ n: 1, app: 'lane-1', kind: 'click' }], specContent: '// s\n', approvalEntry: { at: 'x' } });

before(async () => {
  remote = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-app-remote-'));
  ch = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-app-'));
  git(['init', '--bare'], remote);
  git(['clone', '-q', remote, ch], os.tmpdir());
  git(['config', 'user.email', 't@t'], ch);
  git(['config', 'user.name', 'T'], ch);
  git(['commit', '-q', '--allow-empty', '-m', 'init'], ch);
  git(['push', '-q', 'origin', 'HEAD:main'], ch);
  process.env.SIM_CHANNEL_DIR = ch;
  process.env.SIM_CHANNEL = 'on';
  m = await import('../channel.mjs');
});
after(() => {
  m.setChannelApp(null);
  for (const d of [remote, ch]) fs.rmSync(d, { recursive: true, force: true });
  for (const k of ['SIM_CHANNEL_DIR', 'SIM_CHANNEL', 'SIM_CHANNEL_TEST', 'SIM_CHANNEL_LAYOUT']) delete process.env[k];
});
beforeEach(() => { delete process.env.SIM_CHANNEL_TEST; delete process.env.SIM_CHANNEL_LAYOUT; m.setChannelApp('app-a', { legacy_flat: true }); });

describe('채널 앱 자리 (U1)', () => {
  it('앱을 안 정하면 예전 그대로 — 옛 자리 · app_id 없음', async () => {
    m.setChannelApp(null);
    const r = await m.saveBubble({ text: '앱 없음', at: '2026-12-17T01:00:00Z' });
    assert.ok(fs.existsSync(at('bubbles', r.bubble_id + '.json')));
    assert.equal(read(path.join('bubbles', r.bubble_id + '.json')).app_id, undefined);
    assert.equal(m.channelRel('paths', 'x'), path.join('paths', 'x'));
  });

  it('스위치 꺼짐(기본) = 옛 자리에 저장 + app_id 있음', async () => {
    const r = await m.saveBubble({ text: '꺼짐', at: '2026-12-17T02:00:00Z' });
    assert.equal(r.pushed, true);
    assert.equal(read(path.join('bubbles', r.bubble_id + '.json')).app_id, 'app-a');
    await m.savePath(PATH('p-off'));
    assert.equal(read('paths/p-off/path.json').app_id, 'app-a');
    await m.saveExpected({ pathId: 'p-off', expected: { steps: [] } });
    assert.equal(read('paths/p-off/expected.json').app_id, 'app-a');
    assert.ok(!fs.existsSync(at('bubbles', 'app-a')));
  });

  it('스위치 켜짐 = <종류>/<앱>/ 에 저장 (말풍선 · 길 · 실패 케이스)', async () => {
    process.env.SIM_CHANNEL_LAYOUT = 'app';
    const r = await m.saveBubble({ text: '켜짐', at: '2026-12-17T03:00:00Z' });
    assert.equal(read(path.join('bubbles', 'app-a', r.bubble_id + '.json')).app_id, 'app-a');
    await m.savePath(PATH('p-on'));
    assert.equal(read('paths/app-a/p-on/path.json').app_id, 'app-a');
    const f = await m.saveFailure({ caseJson: { name: '실패', at: '2026-12-17T03:30:00Z' }, traceSteps: [], bubbles: [] });
    assert.equal(read(path.join('fails', 'app-a', f.case_id, 'case.json')).app_id, 'app-a');
    assert.equal(m.channelRel('picks', 'BB-new.json'), path.join('picks', 'app-a', 'BB-new.json'));
  });

  it('이미 옛 자리에 있는 기록은 켜짐이어도 그 자리를 가리킨다 (읽기 = 쓰기 자리)', () => {
    process.env.SIM_CHANNEL_LAYOUT = 'app';
    assert.equal(m.channelRel('paths', 'p-off', 'path.json'), path.join('paths', 'p-off', 'path.json'));
    assert.equal(m.channelRel('paths', 'p-off', 'new.json'), path.join('paths', 'p-off', 'new.json'));
    assert.equal(m.channelRel('paths', 'p-on', 'path.json'), path.join('paths', 'app-a', 'p-on', 'path.json'));
  });

  it('읽기는 두 자리를 합친다 · 같은 id 는 새 자리 우선 · 중복 없이 · 다른 앱 것은 안 보임', () => {
    write('paths/dup/path.json', { id: 'dup', name: '옛', status: 'approved', approved_at: '2026-12-16T00:00:00Z' });
    write('paths/app-a/dup/path.json', { id: 'dup', name: '새', status: 'approved', approved_at: '2026-12-16T00:00:00Z', app_id: 'app-a' });
    write('paths/p-b/path.json', { id: 'p-b', name: 'B 것', status: 'approved', approved_at: '2026-12-16T00:00:00Z', app_id: 'app-b' });
    write('bubbles/BB-20261217-0500-bbbb.json', { id: 'BB-20261217-0500-bbbb', text: 'B', at: '2026-12-17T05:00:00Z', app_id: 'app-b' });
    const { approved } = m.listPaths();
    const ids = approved.map((p) => p.id);
    assert.deepEqual(ids.filter((x) => x === 'dup'), ['dup']);
    assert.equal(approved.find((p) => p.id === 'dup').name, '새');
    assert.ok(ids.includes('p-on') && ids.includes('p-off'));
    assert.ok(!ids.includes('p-b'), '다른 앱 길이 보임');
    assert.ok(!ids.includes('app-a'), '앱 자리 폴더를 길로 셈');
    const texts = m.listBubbles(Infinity).map((b) => b.text);
    assert.ok(texts.includes('꺼짐') && texts.includes('켜짐') && texts.includes('앱 없음'));
    assert.ok(!texts.includes('B'));
    assert.equal(m.loadPathRecord('path', 'p-b'), null);
    assert.equal(m.loadPathRecord('path', 'p-on').meta.id, 'p-on');
  });

  it('legacy_flat 없는 어댑터는 옛 자리의 app_id 없는 기록을 안 본다 · 자기 app_id 기록은 본다', () => {
    m.setChannelApp('app-b');
    const ids = m.listPaths().approved.map((p) => p.id);
    assert.deepEqual(ids.sort(), ['p-b']);
    assert.deepEqual(m.listBubbles(Infinity).map((b) => b.text), ['B']);
  });

  it('_test: 켜짐이면 <종류>/<앱>/_test/ · 꺼짐이면 <종류>/_test/', async () => {
    process.env.SIM_CHANNEL_TEST = '1';
    process.env.SIM_CHANNEL_LAYOUT = 'app';
    const r = await m.saveBubble({ text: '시험 켜짐', at: '2026-12-17T06:00:00Z' });
    assert.ok(fs.existsSync(at('bubbles', 'app-a', '_test', r.bubble_id + '.json')));
    delete process.env.SIM_CHANNEL_LAYOUT;
    const r2 = await m.saveBubble({ text: '시험 꺼짐', at: '2026-12-17T06:01:00Z' });
    assert.ok(fs.existsSync(at('bubbles', '_test', r2.bubble_id + '.json')));
    const texts = m.listBubbles(Infinity).map((b) => b.text);
    assert.deepEqual(texts.sort(), ['시험 꺼짐', '시험 켜짐']);
  });

  it('checkAcks 는 acks/<앱>/ 과 acks/ 를 함께 본다 · 같은 말풍선의 새 판은 처음 판 자리에', async () => {
    write('acks/app-a/BB-20261217-0700-aaaa.json', {});
    write('acks/BB-20261217-0700-cccc.json', {});
    write('bubbles/BB-20261217-0700-aaaa.json', { id: 'BB-20261217-0700-aaaa', at: 'x' });
    write('bubbles/BB-20261217-0700-cccc.json', { id: 'BB-20261217-0700-cccc', at: 'x' });
    assert.deepEqual(m.checkAcks(['BB-20261217-0700-aaaa', 'BB-20261217-0700-cccc', 'BB-20261217-0700-dddd']).acked, ['BB-20261217-0700-aaaa', 'BB-20261217-0700-cccc']);
    process.env.SIM_CHANNEL_LAYOUT = 'app';
    git(['add', '-A'], ch); git(['commit', '-q', '-m', 'seed'], ch);
    await m.saveBubble({ id: 'BB-20261217-0700-cccc', text: '고침', at: 'y' });
    assert.ok(fs.existsSync(at('bubbles', 'BB-20261217-0700-cccc.v2.json')), '새 판이 처음 판 자리에 없음');
  });

  it('loadApprovedSpecs 는 두 자리에서 이 앱 것만 복원한다', async () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-app-out-'));
    for (const id of ['dup', 'p-b']) fs.writeFileSync(at('paths', id, 'spec.mjs'), '//');
    fs.writeFileSync(at('paths', 'app-a', 'dup', 'spec.mjs'), '//');
    const { count } = await m.loadApprovedSpecs(out);
    const got = fs.readdirSync(out).sort();
    assert.ok(got.includes('p-on.spec.mjs') && got.includes('p-off.spec.mjs') && got.includes('dup.spec.mjs'));
    assert.ok(!got.includes('p-b.spec.mjs'));
    assert.equal(count, got.length);
    fs.rmSync(out, { recursive: true, force: true });
  });

  it('setChannelApp 은 앱 id 모양을 검사한다', () => {
    assert.throws(() => m.setChannelApp('../x'));
    assert.throws(() => m.setChannelApp('_test'));
  });
});

// M0-1217-X: 설계심 "시험으로 보내기" — 호출 단위 test 옵션 (환경변수 SIM_CHANNEL_TEST 없이)
describe('saveBubble(…, { test: true }) — 시험 말풍선 자리', () => {
  it('새 자리(스위치 켜짐): bubbles/<app>/_test/ 에 쓰고 기록에 test: true · 기본은 bubbles/<app>/', async () => {
    process.env.SIM_CHANNEL_LAYOUT = 'app';
    const t = await m.saveBubble({ text: 'X 시험 새', at: '2026-12-17T09:00:00Z' }, [], { test: true });
    assert.equal(t.pushed, true);
    assert.ok(fs.existsSync(at('bubbles', 'app-a', '_test', t.bubble_id + '.json')));
    assert.ok(!fs.existsSync(at('bubbles', 'app-a', t.bubble_id + '.json')));
    assert.equal(read(path.join('bubbles', 'app-a', '_test', t.bubble_id + '.json')).test, true);
    const d = await m.saveBubble({ text: 'X 진짜 새', at: '2026-12-17T09:01:00Z' });
    assert.ok(fs.existsSync(at('bubbles', 'app-a', d.bubble_id + '.json')));
    assert.equal(read(path.join('bubbles', 'app-a', d.bubble_id + '.json')).test, undefined);
  });

  it('옛 자리(스위치 꺼짐): bubbles/_test/ 에 쓰고 · 기본은 bubbles/ 최상위', async () => {
    const t = await m.saveBubble({ text: 'X 시험 옛', at: '2026-12-17T09:02:00Z' }, [], { test: true });
    assert.ok(fs.existsSync(at('bubbles', '_test', t.bubble_id + '.json')));
    assert.ok(!fs.existsSync(at('bubbles', t.bubble_id + '.json')));
    const d = await m.saveBubble({ text: 'X 진짜 옛', at: '2026-12-17T09:03:00Z' });
    assert.ok(fs.existsSync(at('bubbles', d.bubble_id + '.json')));
    assert.match(git(['log', '-2', '--format=%s'], ch), new RegExp(`bubble \\(test\\): ${t.bubble_id}`));
  });

  it('앱을 안 정해도 test 옵션은 bubbles/_test/ · 같은 시험 말풍선의 새 판도 _test/ 에', async () => {
    m.setChannelApp(null);
    const t = await m.saveBubble({ text: 'X 시험 앱없음', at: '2026-12-17T09:04:00Z' }, [], { test: true });
    assert.ok(fs.existsSync(at('bubbles', '_test', t.bubble_id + '.json')));
    const v2 = await m.saveBubble({ id: t.bubble_id, text: 'X 시험 고침', at: '2026-12-17T09:05:00Z' }, [], { test: true });
    assert.equal(v2.bubble_id, t.bubble_id);
    assert.equal(read(path.join('bubbles', '_test', t.bubble_id + '.v2.json')).revision, 2);
  });

  it('test 옵션이 없으면 SIM_CHANNEL_TEST=1 동작은 예전 그대로', async () => {
    process.env.SIM_CHANNEL_TEST = '1';
    const r = await m.saveBubble({ text: 'X 환경변수', at: '2026-12-17T09:06:00Z' });
    assert.ok(fs.existsSync(at('bubbles', '_test', r.bubble_id + '.json')));
    assert.equal(read(path.join('bubbles', '_test', r.bubble_id + '.json')).test, undefined);
  });
});
