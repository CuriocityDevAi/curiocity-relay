// M1-1216-C: 설계심 채널 감시 장치 — 처음 켜기 · 일감 모양 3가지 · 허브 고르기 · 다음 알파벳 · 멱등 · 상한 · 끄기.
// 실행: node --test scripts/__tests__/sim-channel-watch.test.mjs   (가짜 채널 · 가짜 relay = 임시 폴더의 bare repo · 실제 채널/relay 무접촉)
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { allIds, capacity, config, main, mmddWIB, newItems, nextId, pickHub, renderTask, run, scanChannel, status } from '../sim-channel-watch.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOW = Date.parse('2026-12-17T03:00:00Z'); // WIB 10:00 · 12-17
const git = (dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const quiet = () => {};

// ── 가짜 채널 · relay ─────────────────────────────────────────────────────
const C268 = 'FC-20261217-0231-c268', B5E5E = 'BB-20261217-0231-5e5e';
const fcCase = (id, bb, want, at = '2026-12-17T02:00:00Z') => ({ id, at, name: 'pos.sell → pos.tender.cash', flow: '판매 → 결제', path_id: 'p1', version: { fork: '0c9770f' }, want_proposal: want,
  bubbles: [{ id: bb, kind: 'wrong', text: `${id} 문제\n둘째 줄 0812-3456-7890`, expected: '버튼으로 고르게', want_proposal: want, step: 6, where: 'POS · 현금 결제', screen_id: 'pos.tender.cash', targets: [{ app: 'pos', testid: 'card-bank-input' }] }] });
const bubble = (id, extra = {}) => ({ id, at: '2026-12-17T02:30:00Z', app: 'meros-pos-cd', testid: ['cd-earned-points'], step_id: '2', path_id: 'p1', text: `${id} 말풍선 글`, ...extra });

function mkChannel(root) {
  const bare = path.join(root, 'channel.git'), wt = path.join(root, 'channel-wt');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare]);
  execFileSync('git', ['clone', '-q', bare, wt], { stdio: 'ignore' });
  git(wt, 'checkout', '-q', '-b', 'main');
  fs.writeFileSync(path.join(wt, 'CHANNEL.md'), '# 가짜 채널\n'); git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'init'); git(wt, 'push', '-q', 'origin', 'main');
  return { bare, wt, put: (files, msg) => {
    for (const [p, v] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(wt, p)), { recursive: true }); fs.writeFileSync(path.join(wt, p), typeof v === 'string' ? v : JSON.stringify(v, null, 2)); }
    git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', msg); git(wt, 'push', '-q', 'origin', 'main');
  } };
}
const addFail = (ch, id, bb, want, at) => { const c = fcCase(id, bb, want, at); ch.put({ [`fails/${id}/case.json`]: c, [`bubbles/${bb}.json`]: { ...c.bubbles[0], fail_case_id: id, at: c.at } }, `fail: ${id} 말풍선 1`); };
const addBubble = (ch, id, extra) => ch.put({ [`bubbles/${id}.json`]: bubble(id, extra) }, `bubble: ${id} 2`);

function mkRelay(root, hubs = { m0: { current: null }, m1: { current: 'M1-1216-C' }, m2: { current: null }, m3: { current: null }, r0: { current: null } }, queue = {}) {
  const bare = path.join(root, 'relay.git'), wt = path.join(root, 'relay-wt');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare]);
  execFileSync('git', ['clone', '-q', bare, wt], { stdio: 'ignore' });
  git(wt, 'checkout', '-q', '--orphan', 'runner-status');
  fs.writeFileSync(path.join(wt, 'all.json'), JSON.stringify({ hubs }));
  git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'rs'); git(wt, 'push', '-q', 'origin', 'runner-status');
  git(wt, 'checkout', '-q', '--orphan', 'main'); git(wt, 'rm', '-rq', '--cached', '.'); fs.rmSync(path.join(wt, 'all.json'));
  for (const h of ['m0', 'm1', 'm2', 'm3', 'r0']) { fs.mkdirSync(path.join(wt, 'queue', h), { recursive: true }); fs.writeFileSync(path.join(wt, 'queue', h, '.keep'), ''); }
  fs.mkdirSync(path.join(wt, 'status', 'claims'), { recursive: true }); fs.writeFileSync(path.join(wt, 'status', 'claims', '.keep'), '');
  for (const [h, ids] of Object.entries(queue)) for (const id of ids) fs.writeFileSync(path.join(wt, 'queue', h, `${id}.md`), id);
  git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'init'); git(wt, 'push', '-q', 'origin', 'main');
  return { bare, wt, pull: () => { git(wt, 'fetch', '-q', 'origin', 'main'); git(wt, 'reset', '-q', '--hard', 'origin/main'); } };
}

function setup(opts = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simwatch-'));
  const ch = mkChannel(root), rl = mkRelay(root, opts.hubs, opts.queue);
  const env = { SIM_WATCH_HOME: path.join(root, 'home'), SIM_WATCH_CHANNEL_REPO: ch.bare, SIM_WATCH_RELAY_REPO: rl.bare, SIM_WATCH_NOW: String(NOW), SIM_WATCH_LAUNCHD: 'skip' };
  const cfg = (now = NOW) => config({ ...env, SIM_WATCH_NOW: String(now) });
  return { root, ch, rl, env, cfg };
}
const queued = (rl) => { rl.pull(); return ['m0', 'm1', 'm2', 'm3', 'r0'].flatMap((h) => fs.readdirSync(path.join(rl.wt, 'queue', h)).filter((f) => f.endsWith('.md')).map((f) => `${h}/${f}`)); };
const relayCommits = (rl) => Number(git(rl.bare, 'rev-list', '--count', 'main'));

// ── 순수 함수 ──────────────────────────────────────────────────────────────
describe('허브 고르기', () => {
  const st = (o) => ({ hubs: Object.fromEntries(Object.entries(o).map(([h, c]) => [h, { current: c }])) });
  it('쉬는 허브(돌고 있지 않고 큐 0)를 고른다', () => {
    assert.equal(pickHub(st({ m0: 'X', m1: null, m2: null }), { m0: 0, m1: 2, m2: 0 }), 'm2');
  });
  it('쉬는 허브가 없으면 큐가 가장 짧은 허브(돌고 있으면 +1)', () => {
    assert.equal(pickHub(st({ m0: 'X', m1: 'Y', m2: null }), { m0: 0, m1: 3, m2: 2 }), 'm0');
    assert.equal(pickHub(st({ m0: 'X', m1: 'Y', m2: null }), { m0: 2, m1: 3, m2: 1 }), 'm2');
  });
  it('R0 는 쉬어도 고르지 않는다', () => {
    assert.equal(pickHub(st({ m0: 'X', m1: 'Y', r0: null }), { m0: 1, m1: 1, r0: 0 }), 'm0');
    assert.equal(pickHub(st({ r0: null }), { r0: 0 }), null);
  });
  it('runner-status 가 없으면 큐 길이로만', () => {
    assert.equal(pickHub(null, { m0: 2, m1: 1, r0: 0 }), 'm1');
  });
});

describe('다음 알파벳 ID', () => {
  it('그 날 첫 일감 = A · 있는 것 다음 · 다른 날/허브는 무시', () => {
    assert.equal(nextId('m2', '1217', []), 'M2-1217-A');
    assert.equal(nextId('m2', '1217', ['M2-1217-A.md', 'M2-1217-C.json', 'M2-1216-F.md', 'M1-1217-K.md']), 'M2-1217-D');
    assert.equal(nextId('m2', '1217', ['M2-1217-B-report.md']), 'M2-1217-C');
  });
  it('Z 다음은 AA · AZ 다음은 BA', () => {
    assert.equal(nextId('m0', '1217', ['M0-1217-Z.md']), 'M0-1217-AA');
    assert.equal(nextId('m0', '1217', ['M0-1217-AZ.md', 'M0-1217-Y.md']), 'M0-1217-BA');
  });
  it('날짜 = WIB', () => {
    assert.equal(mmddWIB(Date.parse('2026-12-16T18:00:00Z')), '1217');
    assert.equal(mmddWIB(Date.parse('2026-12-16T16:59:00Z')), '1216');
  });
});

describe('상한 계산', () => {
  const at = (minAgo) => ({ at: new Date(NOW - minAgo * 60000).toISOString() });
  it('한 번에 최대 3 · 지난 1시간 6건이면 0', () => {
    assert.equal(capacity([], NOW).n, 3);
    assert.equal(capacity([at(10), at(20), at(30), at(40), at(50)], NOW).n, 1);
    assert.equal(capacity([at(1), at(2), at(3), at(4), at(5), at(6)], NOW).n, 0);
    assert.equal(capacity([at(61), at(62), at(63), at(64), at(65), at(66)], NOW).n, 3);
  });
});

describe('일감 모양 3가지', () => {
  const tail = fs.readFileSync(path.join(SCRIPTS, 'sim-watch-templates', 'tail.md'), 'utf8');
  const scanOf = (fails, bubbles) => ({ fails: fails.map((c) => ({ ...c, _path: `fails/${c.id}/case.json` })), bubbles: bubbles.map((b) => ({ ...b, _path: `bubbles/${b.id}.json` })) });
  const common = (md, id) => {
    assert.match(md, new RegExp(`^${id}\\n모델: opus\\n분류: 설계심\\n출처: .+\\n예상: 45분\\n왕복: 110\\n원장 대사: .+`));
    for (const h of ['## 고정 머리', '## 목적(쉬운 말)', '## [REQ]', '## [DOC]', '## [BUILD]', '## [REPORT]', '## 상시 조항']) assert.ok(md.includes(h), h);
    assert.ok(md.endsWith(tail), '상시 조항 = 템플릿 그대로');
    assert.doesNotMatch(md, /\{\{\w+\}\}/);
  };
  it('실패 케이스 + 화면 제안 받기 → 시안 2개 올리기 · 원문 그대로 · 전화번호 가림', () => {
    const c = fcCase('FC-20261217-0900-aaaa', 'BB-20261217-0900-bbbb', true);
    const [it] = newItems(scanOf([c], [{ ...c.bubbles[0], fail_case_id: c.id }]), {});
    assert.equal(it.kind, 'fail-proposal');
    const md = renderTask({ id: 'M2-1217-A', hub: 'm2', item: it, commit: 'abc1234' });
    common(md, 'M2-1217-A');
    assert.match(md, /화면 제안 2안 올리기/);
    assert.match(md, /시안 2개 HTML/);
    assert.match(md, /--bubble BB-20261217-0900-bbbb --n 1/);
    assert.match(md, /> FC-20261217-0900-aaaa 문제\n> 둘째 줄/);
    assert.match(md, /> 버튼으로 고르게/);
    assert.doesNotMatch(md, /3456-7890/);
    assert.match(md, /`abc1234`/);
    assert.match(md, /m2\/M2-1217-A-report\.md/);
  });
  it('실패 케이스 + 이슈만 → 원인 진단과 고칠 계획 · 코드 수정 금지', () => {
    const c = fcCase('FC-20261217-0900-cccc', 'BB-20261217-0900-dddd', false);
    const [it] = newItems(scanOf([c], []), {});
    assert.equal(it.kind, 'fail-issue');
    const md = renderTask({ id: 'M3-1217-B', hub: 'm3', item: it, commit: 'x' });
    common(md, 'M3-1217-B');
    assert.match(md, /원인 진단과 고칠 계획/);
    assert.match(md, /코드 수정 금지/);
    assert.match(md, /실패 케이스 · 이슈만/);
    assert.doesNotMatch(md, /시안 2개/);
  });
  it('말풍선만 → 진단 · 말풍선 원문', () => {
    const b = bubble('BB-20261217-0930-eeee');
    const [it] = newItems(scanOf([], [b]), {});
    assert.equal(it.kind, 'bubble');
    const md = renderTask({ id: 'M0-1217-A', hub: 'm0', item: it, commit: 'y' });
    common(md, 'M0-1217-A');
    assert.match(md, /말풍선 BB-20261217-0930-eeee — 원인 진단/);
    assert.match(md, /> BB-20261217-0930-eeee 말풍선 글/);
    assert.match(md, /말풍선만/);
  });
  it('채널 파일의 시각이 깨져 있어도 일감은 만든다', () => {
    const b = bubble('BB-20261217-0930-badt', { at: '2026-12-17T03:1-:00Z' });
    const md = renderTask({ id: 'M0-1217-A', hub: 'm0', item: newItems(scanOf([], [b]), {})[0], commit: 'y' });
    assert.match(md, /원장 대사: Kyu \(시각 모름\) .*시각 없음/);
  });
  it('이미 본 FC 에 나중에 붙은 말풍선은 따로 1건 · FC 에 딸린 말풍선은 FC 와 한 건', () => {
    const c = fcCase('FC-20261217-0900-ffff', 'BB-20261217-0900-gggg', false);
    const late = bubble('BB-20261217-1000-hhhh', { fail_case_id: c.id, want_proposal: true });
    const scan = scanOf([c], [{ ...c.bubbles[0], fail_case_id: c.id }, late]);
    assert.deepEqual(newItems(scan, {}).map((x) => x.key), [c.id, late.id]);
    const items = newItems(scan, { [c.id]: 1, 'BB-20261217-0900-gggg': 1 });
    assert.deepEqual(items.map((x) => [x.key, x.kind]), [[late.id, 'fail-proposal']]);
  });
});

// ── 실제 git (가짜 채널 · 가짜 relay) ──────────────────────────────────────
describe('처음 켜기', () => {
  it('지금까지 들어온 것은 모두 본 것 · c268 은 채널에 없어도 본 것 · 일감 0', () => {
    const t = setup();
    addFail(t.ch, 'FC-20261216-1000-old1', 'BB-20261216-1000-old2', true);
    addBubble(t.ch, 'BB-20261216-1100-old3');
    const r = run(t.cfg(), quiet);
    assert.equal(r.status, 'init');
    const st = JSON.parse(fs.readFileSync(t.cfg().state, 'utf8'));
    for (const id of ['FC-20261216-1000-old1', 'BB-20261216-1000-old2', 'BB-20261216-1100-old3', C268, B5E5E]) assert.ok(st.seen[id], id);
    assert.deepEqual(queued(t.rl), []);
    assert.equal(run(t.cfg(), quiet).status, 'idle');
  });
  it('채널에 c268 이 있어도 처음 켜면 일감 안 만듦', () => {
    const t = setup();
    addFail(t.ch, C268, B5E5E, true, '2026-12-16T19:31:59Z');
    run(t.cfg(), quiet);
    assert.equal(run(t.cfg(), quiet).status, 'idle');
    assert.deepEqual(queued(t.rl), []);
  });
});

describe('발부 · 멱등', () => {
  let t;
  beforeEach(() => { t = setup(); run(t.cfg(), quiet); });
  it('새 FC 1건 → 쉬는 허브(m0)에 M0-1217-A · log · 상태 기록 · 두 번 돌려도 1건', () => {
    addFail(t.ch, 'FC-20261217-0900-new1', 'BB-20261217-0900-new2', true);
    const r = run(t.cfg(), quiet);
    assert.deepEqual(r.made.map((m) => [m.id, m.hub]), [['M0-1217-A', 'm0']]);
    assert.deepEqual(queued(t.rl), ['m0/M0-1217-A.md']);
    const log = fs.readFileSync(path.join(t.rl.wt, 'ledger', 'sim-watch-log.md'), 'utf8');
    assert.match(log, /\| 2026-12-17 10:00 WIB \| FC-20261217-0900-new1 \(BB-20261217-0900-new2\) \| 실패 케이스 · 화면 제안 받기 \| M0-1217-A \| m0 \|/);
    const st = JSON.parse(fs.readFileSync(t.cfg().state, 'utf8'));
    assert.equal(st.seen['FC-20261217-0900-new1'].task, 'M0-1217-A');
    assert.equal(st.seen['BB-20261217-0900-new2'].task, 'M0-1217-A');
    const n = relayCommits(t.rl);
    assert.equal(run(t.cfg(), quiet).status, 'idle');
    assert.equal(relayCommits(t.rl), n);
    assert.deepEqual(queued(t.rl), ['m0/M0-1217-A.md']);
  });
  it('상태 파일이 사라져도 relay 기록에 있는 것은 다시 안 냄', () => {
    addFail(t.ch, 'FC-20261217-0900-new1', 'BB-20261217-0900-new2', false);
    run(t.cfg(), quiet);
    const st = JSON.parse(fs.readFileSync(t.cfg().state, 'utf8'));
    delete st.seen['FC-20261217-0900-new1']; delete st.seen['BB-20261217-0900-new2'];
    fs.writeFileSync(t.cfg().state, JSON.stringify(st));
    const r = run(t.cfg(), quiet);
    assert.deepEqual(r.made, []);
    assert.deepEqual(queued(t.rl), ['m0/M0-1217-A.md']);
  });
  // M2-1217-C (R0-1217-A B1): push 는 올라갔는데 상태 파일을 저장하기 전에 죽은 것 = run 전 state 사본으로 되돌림.
  // 그 뒤 두 차례 더 돌려도 일감 수가 늘지 않아야 한다(둘째 차례에 같은 FC 의 말풍선이 새 일감이 되던 문제).
  const crashAfterPush = (add) => {
    const before = fs.readFileSync(t.cfg().state, 'utf8');
    add();
    const r = run(t.cfg(), quiet);
    assert.equal(r.made.length, 1);
    const n = queued(t.rl).length, c = relayCommits(t.rl);
    fs.writeFileSync(t.cfg().state, before); // 저장 전에 죽음
    for (let i = 1; i <= 2; i++) {
      const again = run(t.cfg(NOW + i * 120_000), quiet);
      assert.deepEqual(again.made ?? [], [], `다시 ${i}차례째에 일감이 또 생김: ${JSON.stringify(again.made)}`);
    }
    assert.equal(queued(t.rl).length, n, '일감 수 증가 0');
    assert.equal(relayCommits(t.rl), c, 'relay 커밋 증가 0');
  };
  it('push 뒤 · 상태 저장 전에 죽어도 다시 돌면 중복 0 — FC 만 1건', () => {
    crashAfterPush(() => t.ch.put({ 'fails/FC-20261217-0910-solo/case.json': { id: 'FC-20261217-0910-solo', at: '2026-12-17T02:10:00Z', name: 'pos.sell', bubbles: [] } }, 'fail: FC 만'));
  });
  it('push 뒤 · 상태 저장 전에 죽어도 다시 돌면 중복 0 — FC + 말풍선 1건', () => {
    crashAfterPush(() => addFail(t.ch, 'FC-20261217-0911-aaaa', 'BB-20261217-0911-aa01', true));
    const log = fs.readFileSync(path.join(t.rl.wt, 'ledger', 'sim-watch-log.md'), 'utf8');
    assert.match(log, /\| FC-20261217-0911-aaaa \(BB-20261217-0911-aa01\) \|/, 'relay 로그에 말풍선 id 도 적힘');
  });
  it('push 뒤 · 상태 저장 전에 죽어도 다시 돌면 중복 0 — 말풍선만 1건', () => {
    crashAfterPush(() => addBubble(t.ch, 'BB-20261217-0912-only'));
  });
  it('상태가 날아간 뒤에도 이미 낸 FC 에 나중에 붙은 새 말풍선은 1건 낸다(막힘 과잉 아님)', () => {
    const before = fs.readFileSync(t.cfg().state, 'utf8');
    addFail(t.ch, 'FC-20261217-0913-late', 'BB-20261217-0913-la01', false);
    run(t.cfg(), quiet);
    fs.writeFileSync(t.cfg().state, before);
    addBubble(t.ch, 'BB-20261217-0914-la02', { fail_case_id: 'FC-20261217-0913-late' });
    const r = run(t.cfg(NOW + 120_000), quiet);
    assert.deepEqual(r.made.map((m) => m.key), ['BB-20261217-0914-la02']);
    assert.equal(queued(t.rl).length, 2);
  });
  it('겹쳐 돈 두 번째 실행(잠금 있음 · 주인 살아 있음)은 그냥 끝남', () => {
    addBubble(t.ch, 'BB-20261217-0930-lck1');
    fs.mkdirSync(t.cfg().lock); fs.writeFileSync(path.join(t.cfg().lock, 'pid'), String(process.pid));
    assert.equal(run(t.cfg(), quiet).status, 'locked');
    assert.deepEqual(queued(t.rl), []);
    fs.rmSync(t.cfg().lock, { recursive: true });
    assert.equal(run(t.cfg(), quiet).made.length, 1);
  });
  it('여러 건이면 허브를 나눠 받는다(방금 낸 허브는 바쁜 것으로) · 같은 허브 두 번째는 다음 알파벳', () => {
    addFail(t.ch, 'FC-20261217-0901-aaa1', 'BB-20261217-0901-aaa2', true);
    addFail(t.ch, 'FC-20261217-0902-bbb1', 'BB-20261217-0902-bbb2', false);
    addBubble(t.ch, 'BB-20261217-0903-ccc1');
    const r = run(t.cfg(), quiet);
    assert.deepEqual(r.made.map((m) => `${m.hub}:${m.id}`), ['m0:M0-1217-A', 'm2:M2-1217-A', 'm3:M3-1217-A']);
    addBubble(t.ch, 'BB-20261217-0904-ddd1');
    const r2 = run(t.cfg(NOW + 60000), quiet);
    assert.equal(r2.made[0].id.endsWith('-B'), true);
  });
});

describe('상한', () => {
  it('한 번에 3건 → 남은 것은 다음 차례 · 시간당 6건 넘으면 멈추고 alerts 기록(같은 시간엔 1번만)', () => {
    const t = setup();
    run(t.cfg(), quiet);
    for (let i = 0; i < 8; i++) addBubble(t.ch, `BB-20261217-09${String(10 + i)}-c${i}c${i}`);
    const r1 = run(t.cfg(), quiet);
    assert.equal(r1.made.length, 3); assert.equal(r1.left, 5);
    t.rl.pull();
    assert.match(fs.readFileSync(path.join(t.rl.wt, 'ledger', 'sim-watch-alerts.md'), 'utf8'), /한 번에 3건 상한에 걸려 멈춤 · 이번에 3건 냄 · 남은 5건/);
    const r2 = run(t.cfg(NOW + 2 * 60000), quiet);
    assert.equal(r2.made.length, 3);
    const r3 = run(t.cfg(NOW + 4 * 60000), quiet);
    assert.equal(r3.made.length, 0); assert.equal(r3.left, 2);
    t.rl.pull();
    const alerts = fs.readFileSync(path.join(t.rl.wt, 'ledger', 'sim-watch-alerts.md'), 'utf8');
    assert.match(alerts, /시간당 6건 상한에 걸려 멈춤 · 이번에 0건 냄 · 남은 2건/);
    const n = relayCommits(t.rl);
    run(t.cfg(NOW + 6 * 60000), quiet); // 같은 시간 같은 까닭 = 경고 다시 안 씀
    assert.equal(relayCommits(t.rl), n);
    assert.equal(queued(t.rl).length, 6);
    const r5 = run(t.cfg(NOW + 61 * 60000), quiet); // 1시간 지나면 이어서
    assert.equal(r5.made.length, 2);
  });
});

describe('끄기', () => {
  it('OFF 파일이 있으면 pull 도 쓰기도 안 함(첫 실행 · 채널 clone 도 안 만듦)', () => {
    const t = setup();
    fs.mkdirSync(t.cfg().home, { recursive: true }); fs.writeFileSync(t.cfg().off, '');
    assert.equal(run(t.cfg(), quiet).status, 'off');
    assert.equal(fs.existsSync(t.cfg().channelDir), false);
    assert.equal(fs.existsSync(t.cfg().state), false);
  });
  it('ds watch off → 무동작 · ds watch status = 꺼짐 · ds watch on → 다시 돎', () => {
    const t = setup();
    run(t.cfg(), quiet);
    addBubble(t.ch, 'BB-20261217-0930-off1');
    const ds = (a) => spawnSync('bash', [path.join(SCRIPTS, 'ds.sh'), 'watch', a], { env: { ...process.env, ...t.env }, encoding: 'utf8' });
    const off = ds('off');
    assert.equal(off.status, 0, off.stderr);
    assert.ok(fs.existsSync(t.cfg().off));
    const before = fs.readFileSync(t.cfg().state, 'utf8');
    const ch0 = git(t.cfg().channelDir, 'rev-parse', 'HEAD');
    assert.equal(run(t.cfg(), quiet).status, 'off');
    assert.equal(fs.readFileSync(t.cfg().state, 'utf8'), before);
    assert.equal(git(t.cfg().channelDir, 'rev-parse', 'HEAD'), ch0, 'pull 안 함');
    assert.deepEqual(queued(t.rl), []);
    assert.match(ds('status').stdout, /감시 장치: 꺼짐/);
    assert.equal(ds('on').status, 0);
    assert.equal(run(t.cfg(), quiet).made.length, 1);
    const s = ds('status').stdout;
    assert.match(s, /감시 장치: 켜짐/);
    assert.match(s, /마지막 만든 일감: M0-1217-A/);
    assert.match(s, /지난 1시간 만든 일감: 1건/);
  });
  it('plist 앞머리도 OFF 파일을 본다 · 주기 120초 · peer-watch clone 의 스크립트', () => {
    const p = fs.readFileSync(path.join(SCRIPTS, 'launchd', 'com.curiocity.sim-channel-watch.plist'), 'utf8');
    assert.match(p, /\[ -e "\$HOME\/\.hub-runner\/sim-watch\/OFF" \] &amp;&amp; exit 0/);
    assert.match(p, /<key>StartInterval<\/key>\s*<integer>120<\/integer>/);
    assert.match(p, /\.peer-watch-relay\/scripts\/sim-channel-watch\.mjs" run/);
  });
});

// M2-1217-C (R0-1217-A B2): 끄는 법 ③ = --remove (plist 삭제) · 실제 launchd 는 안 건드림(launchctl = 가짜 · HOME = 임시)
describe('끄는 법 ③ --remove (재부팅 뒤에도 꺼진 채)', () => {
  const fakeEnv = () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simwatch-rm-'));
    const home = path.join(root, 'home'), bin = path.join(root, 'bin'), calls = path.join(root, 'launchctl.calls');
    fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'launchctl'), `#!/bin/bash\necho "$*" >> "${calls}"\nexit 0\n`, { mode: 0o755 });
    const env = { ...process.env, HOME: home, PATH: `${bin}:/usr/bin:/bin:/usr/sbin` };
    const sh = (...a) => spawnSync('bash', [path.join(SCRIPTS, 'sim-channel-watch-install.sh'), ...a], { env, encoding: 'utf8' });
    return { home, calls, sh, plist: path.join(home, 'Library', 'LaunchAgents', 'com.curiocity.sim-channel-watch.plist') };
  };
  it('설치(load 안 함) → --remove = launchctl bootout 1번 · plist 삭제 · 상태 폴더는 남김', () => {
    const f = fakeEnv();
    const inst = f.sh();
    assert.equal(inst.status, 0, inst.stderr + inst.stdout);
    assert.ok(fs.existsSync(f.plist), '설치 = plist 놓음');
    assert.equal(fs.existsSync(f.calls), false, '설치만 = launchctl 호출 0');
    const rm = f.sh('--remove');
    assert.equal(rm.status, 0, rm.stderr + rm.stdout);
    assert.equal(fs.existsSync(f.plist), false, 'plist 삭제 = 재로그인·재부팅 때 launchd 가 다시 올릴 파일이 없음');
    assert.match(fs.readFileSync(f.calls, 'utf8'), /^bootout gui\/\d+\/com\.curiocity\.sim-channel-watch\n$/);
    assert.ok(fs.existsSync(path.join(f.home, '.hub-runner', 'sim-watch')), '상태 폴더 남김');
    assert.match(rm.stdout, /재부팅 뒤에도 안 켜짐/);
    assert.equal(f.sh('--remove').status, 0, '두 번 해도 성공');
  });
  it('안내문 어디에도 -w 없는 launchctl unload 를 끄는 법으로 적지 않는다', () => {
    for (const f of ['sim-channel-watch.mjs', 'sim-channel-watch-install.sh', 'ds.sh', 'launchd/com.curiocity.sim-channel-watch.plist']) {
      const txt = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
      for (const line of txt.split('\n').filter((l) => /launchctl unload/.test(l))) assert.match(line, /unload -w|✖|-w 없는/, `${f}: ${line}`);
    }
    assert.match(fs.readFileSync(path.join(SCRIPTS, 'sim-channel-watch.mjs'), 'utf8'), /③ bash scripts\/sim-channel-watch-install\.sh --remove/);
  });
});

describe('nit 고침 (R0-1217-A)', () => {
  it('nit 1: 상태 파일을 지워도 .bak 으로 이어가서 그 사이 새 항목을 잃지 않는다', () => {
    const t = setup();
    run(t.cfg(), quiet);
    run(t.cfg(NOW + 60_000), quiet); // 한 번 더 저장 → .bak 생김
    fs.rmSync(t.cfg().state);
    addBubble(t.ch, 'BB-20261217-0920-bak1');
    const r = run(t.cfg(NOW + 120_000), quiet);
    assert.deepEqual(r.made.map((m) => m.key), ['BB-20261217-0920-bak1']);
  });
  it('nit 4: 잠금 폴더만 있고 pid 가 아직 없으면(방금 잡힌 잠금) 남의 잠금을 지우지 않고 그냥 끝남', () => {
    const t = setup();
    fs.mkdirSync(t.cfg().lock, { recursive: true });
    assert.equal(run(t.cfg(), quiet).status, 'locked');
    assert.ok(fs.existsSync(t.cfg().lock), '남의 잠금 그대로');
  });
  it('nit 5: 한국형 번호도 가린다 · nit 6: 원문 안의 {{HUB}} 는 그대로 인용', () => {
    const b = bubble('BB-20261217-0921-kr01', { text: '연락 010-1234-5678 · {{HUB}} {{ID}} 그대로' });
    const [it] = newItems({ fails: [], bubbles: [{ ...b, _path: 'bubbles/x.json' }] }, {});
    const md = renderTask({ id: 'M2-1217-Z', hub: 'm2', item: it, commit: 'abc' });
    assert.doesNotMatch(md, /010-1234-5678/);
    assert.match(md, /> 연락 \[전화번호 가림\] · \{\{HUB\}\} \{\{ID\}\} 그대로/);
  });
});

describe('status 출력 (한 번도 안 돎)', () => {
  it('켜짐 · 아직 한 번도 안 돎', () => {
    const t = setup();
    assert.match(status(t.cfg()), /감시 장치: 켜짐\n아직 한 번도 안 돎/);
    assert.equal(main(['nope'], t.cfg()), 2);
  });
});

describe('scan · allIds', () => {
  it('_test 와 모양이 다른 이름은 뺀다', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simwatch-scan-'));
    fs.mkdirSync(path.join(root, 'bubbles', '_test'), { recursive: true });
    fs.writeFileSync(path.join(root, 'bubbles', '_test', 'BB-20261217-0100-tttt.json'), '{}');
    fs.writeFileSync(path.join(root, 'bubbles', 'BB-20261217-0100-aaaa.json'), JSON.stringify(bubble('BB-20261217-0100-aaaa')));
    fs.writeFileSync(path.join(root, 'bubbles', 'README.json'), '{}');
    const s = scanChannel(root);
    assert.deepEqual(s.bubbles.map((b) => b.id), ['BB-20261217-0100-aaaa']);
    assert.ok(allIds(s).includes(C268));
  });
});
