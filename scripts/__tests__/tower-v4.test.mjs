// M1-1212-E — tower 개편 4판: 계획 파일 · 섹션 커서/상세 · 정렬 스냅샷 · 러너 예상분
// 스냅샷 갱신: UPDATE_SNAPSHOT=1 node --test scripts/__tests__/tower-v4.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { displayWidth, pinColumns, stripAnsi, wrapWidth } from '../watch/text-width.mjs';
import { appendRequest, applyRequests, applyRequestsToFile, emptyPlan, makeRequest, parseExpectedMin, readPlan, readRequests, rebuildOrders, splitIssued, traceOf, validatePlan } from '../watch/plan.mjs';
import { buildArchive, parseAudit } from '../watch/archive.mjs';
import { CLOSED_STATES, isClosed, isArchiveExcluded } from '../watch/closed-states.mjs';
import { firstKyuQuote, hideClosedTodos, markMetConditions, mergeQueueAdds, planStaleMin, readRelayFacts, runnerUpdateNote } from '../watch/plan-freshness.mjs';
import { memLine } from '../watch/mem-watch.mjs';
import { driftProblem } from '../watch/plan-drift-core.mjs';
import { SECTIONS, visibleSections, applyKey, buildHubs, buildRunning, elapsedLevel, initialState, renderDetail, renderMain, renderScreen, row, splitKeys } from '../watch/tower-v4.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const NOW = Date.parse('2026-12-12T07:30:00+07:00');
const at = (min) => new Date(NOW - min * 60_000).toISOString();
const plain = (ls) => ls.map(stripAnsi);
const WIDTHS = [112, 130, 160];

const PLAN = {
  ...emptyPlan(), updated_at: at(5),
  basis: { text: '설계심 먼저 → tower', kyu_quote: '작업 들어가줘', at: at(40) },
  held: [
    { id: 'M1-1212-F', title: '발부된 일감', hub: 'm1', order: 1, waiting_for: '', req_ids: [], kyu_quote: '먼저 해줘', urgent_at: at(20), expected_min: 30 },
    { title: '두 번째 일감', hub: 'm1', order: 3, waiting_for: 'M1-1212-E 끝나면', req_ids: ['R002'], kyu_quote: '' },
    { title: '첫 번째 일감', hub: 'm1', order: 2, waiting_for: 'M3-1212-A 가 머지되고 Kyu 가 실기를 끝내면', req_ids: [], kyu_quote: '' },
    { title: '세 번째 일감', hub: 'm1', order: 4, waiting_for: '', req_ids: [], kyu_quote: '' },
    { title: '원장 반영', hub: 'oke', order: 1, waiting_for: 'Kyu 답', req_ids: [], kyu_quote: '' },
    { title: '허브 미정 일감', hub: 'unassigned', order: 1, waiting_for: '', req_ids: [], kyu_quote: '' },
  ],
  changes: [
    { at: at(10), hub: 'm1', item: '첫 번째 일감', from: 3, to: 2, kind: 'up', kyu_quote: '설계심 최우선' },
    { at: at(10), hub: 'm1', item: '두 번째 일감', from: 2, to: 3, kind: 'down', kyu_quote: '설계심 최우선' },
    { at: at(70), hub: 'm1', item: 'M1-1212-E', from: '새로', to: '바로 발부', kind: 'dispatch', kyu_quote: '작업 들어가줘' },
  ],
  kyu_todo: [
    { kind: '실기', title: 'QRIS 취소 뒤 현금 결제가 되는지 확인하기 — 제목이 아주 길어서 잘려야 하는 경우', what: 'POS 확인', how: '같은 순서로 1번', req_ids: ['R088'], kyu_quote: 'Payment failed' },
    { kind: '결정', title: 'Short', what: '', how: '답 한 줄', req_ids: [], kyu_quote: '' },
  ],
  next: [{ order: 1, title: '묶음', req_ids: ['R018'], waiting_for: 'M3 끝나면', size: 'M' }],
};

const req = (id, o = {}) => ({ id, title: `${id} 제목`, cat: '설계심', priority: 'P1', state_manual: null, redot_count: 0, asked_at: at(3 * 1440), text_versions: [{ at: at(3 * 1440), text: `${id} 원문` }], bubble_ids: [], ...o });
const REQS = [
  req('R018', { title: '바뀐 지점 눈에 띄게 + 흐름 글 요약 — 길고 긴 한글 제목이 열을 밀면 안 된다 ●', redot_count: 2, asked_at: at(12 * 1440) }),
  req('R045', { cat: '방법론', priority: 'P2', title: 'method v2' }), req('R053', { cat: 'storeport', priority: 'P0', redot_count: 12, asked_at: at(120 * 1440) }),
  req('R067'), req('R001', { state_manual: '실기' }), req('R003', { state_manual: '완료' }), req('R002'), req('R025', { state_manual: '보류' }),
];
const AUDIT = parseAudit([
  '## 요약 표', '| R018 | 표 밖 줄 |', '## 1. 이미 됨 (원장 갱신 필요) — 1건', '| R067 | P0 | 설계심 | t | 없음 | relay #184 | 메모 |',
  '## 3. 살아 있음 (오케 할 일) — 3건', '| R018 | P1 | 설계심 | t | 없음 | app.js:261 근거 | M · 의존: #194. 묶음 V |', '| R045 | P2 | 방법론 | t | 없음 | 근거 | S~M · 묶음 M |',
  '## 4. 낡음 후보 — 1건', '| R001 | P0 | 설계심 | t | 실기 | v-lite | 확인 |', '## Kyu 가 결정할 것', '| R045 | 무시 |',
].join('\n'), 'ledger/audit-reqs-x.md');

function model({ plan = PLAN, running, issued, queueIds = new Set(['M1-1212-E', 'M1-1212-F']), problems = [], extra = {} } = {}) {
  const run = running ?? { m1: buildRunning({ h: { current: 'M1-1212-E', started_at: at(37), model: 'sonnet' }, claim: { note: 'runner · model=opus · source=queue-line · expected_min=30 · 로그' }, queue: { title: 'tower 개편 4판 — 요구 = 오케 계획, 허브 큐 중심으로 전부 다시 그리기' }, nowMs: NOW }),
    m3: buildRunning({ fb: { id: 'M3-1212-BB', startedAt: at(5), extraCount: 0 }, queue: { title: '짧은 일', expectedMin: 45 }, nowMs: NOW }) };
  const hubs = buildHubs({ plan, running: run, issued: issued ?? { m1: [{ id: 'M1-1212-F', title: '큐 제목', ageSec: 1200, expectedMin: 30 }], m2: [{ id: 'M2-1212-C', title: '안 빠지는 일감', ageSec: 61 }] }, queueIds, waitStats: { m1: { avgMin: 2.1 } }, nowMs: NOW });
  return {
    nowMs: NOW, timeHM: '07:30', version: '1.50', versionNote: '', runnerStr: 'runner v8.11.9 1분 전', sourceLine: '데이터: GitHub 12초 전 (r=새로)', sourceWarn: false,
    plan, hubs, problems, titles: new Map([['M1-1212-E', 'tower 개편 4판']]), promptsByReqId: new Map(),
    archive: buildArchive({ reqs: REQS, audit: AUDIT, plan, nowMs: NOW }),
    ciData: { allJson: { ci_runners: [] }, runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } }, cloudData: { realCount: 0 }, lastCiByRepo: [] }, ...extra,
  };
}
const PROBLEMS = [
  { msg: '러너 새 버전 v8.11.9 설치가 시험 실패로 막힘 — m1211c-paste-send', where: 'Air 러너', atMs: NOW - 10 * 60_000, level: 'red' },
  { msg: 'M1-1211-C 막힘 — pane busy (2nd · 재시도 소진) 그리고 폭이 좁으면 잘려야 하는 아주 긴 설명이 여기까지 이어진다 끝', where: 'm1 허브', atMs: NOW - 1200 * 60_000, who: 'Kyu', level: 'red' },
  { msg: '짧음', where: 'plan.json', level: 'yellow' },
  { msg: '네 번째 문제', where: 'main CI', level: 'red' },
];
const hubOf = (m, h) => m.hubs.find((x) => x.hub === h);

describe('plan.json', () => {
  it('리포의 초기값이 스키마를 지킨다 · 망가진 파일은 문장으로 알린다', () => {
    assert.deepEqual(validatePlan(JSON.parse(readFileSync(join(ROOT, 'ledger/plan.json'), 'utf8'))), []);
    const errs = validatePlan({ ...PLAN, held: [{ title: '', hub: 'm9', order: 'x' }], changes: [{ at: 'x', hub: 'm1', item: 'a', kind: '?' }] }).join('\n');
    for (const w of ['held[0].title', 'held[0].hub', 'held[0].order', 'changes[0].at', 'changes[0].kind']) assert.ok(errs.includes(w), w);
  });
  it('작업 폴더와 origin/main 중 updated_at 이 최신인 쪽을 쓴다 · 깨진 JSON 도 화면을 죽이지 않는다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'plan-')); mkdirSync(join(dir, 'ledger'));
    const f = join(dir, 'ledger/plan.json');
    writeFileSync(f, JSON.stringify({ ...PLAN, updated_at: at(60) }));
    const newer = JSON.stringify({ ...PLAN, updated_at: at(1), basis: { ...PLAN.basis, text: '새 기준' } });
    assert.equal(readPlan(dir, { gitShow: () => newer }).plan.basis.text, '새 기준');
    assert.equal(readPlan(dir, { gitShow: () => null }).plan.basis.text, PLAN.basis.text);
    writeFileSync(f, '{oops');
    const r = readPlan(dir, { gitShow: () => null });
    assert.deepEqual(r.plan.held, []); assert.match(r.errors[0], /읽기 실패/);
  });
  it('◌ → [ ]: queue 파일이 생기면 보유에서 빠지고 이름·긴급·Kyu 원문을 물려준다', () => {
    assert.ok(splitIssued(PLAN, new Set()).held.some((h) => h.id === 'M1-1212-F'), '발부 전 = ◌');
    const m1 = hubOf(model(), 'm1');
    assert.ok(!m1.held.some((h) => h.id === 'M1-1212-F'));
    assert.equal(m1.issued[0].title, '발부된 일감'); assert.equal(m1.issued[0].quote, '먼저 해줘'); assert.ok(m1.issued[0].urgentAt);
    // 집힌 뒤(실행 중/끝)에도 ◌ 로 되돌아가지 않는다
    assert.ok(!hubOf(model({ issued: {} }), 'm1').held.some((h) => h.id === 'M1-1212-F'));
    const text = plain(renderMain(model(), { W: 160 })).join('\n');
    assert.match(text, /\[\? M1-1212-F 발부된 일감 20분 !07:10\]/);
  });
  it('보유는 order 순서', () => assert.deepEqual(hubOf(model(), 'm1').held.map((h) => h.title), ['첫 번째 일감', '두 번째 일감', '세 번째 일감']));
  it('흔적은 1시간 뒤 사라진다 · 올림 ↑ 밀림 ↓ 새로 +', () => {
    const c = (min, kind) => [{ at: at(min), item: 'X', kind }];
    assert.equal(traceOf(c(59, 'up'), { id: 'X' }, NOW).mark, '↑');
    assert.equal(traceOf(c(59, 'down'), { title: 'X' }, NOW).mark, '↓');
    assert.equal(traceOf(c(0, 'dispatch'), { id: 'X' }, NOW).mark, '+');
    assert.equal(traceOf(c(60, 'up'), { id: 'X' }, NOW), null);
  });
  it('바뀐 순서 상세: 지금 순서에서 거꾸로 되돌려 전/후를 만든다', () => {
    const cs = [{ at: at(10), hub: 'm1', item: 'A', from: 3, to: 1, kind: 'up' }, { at: at(20), hub: 'm1', item: 'C', from: '새로', to: 3, kind: 'new' }];
    const [g1, g2] = rebuildOrders(cs, { m1: ['A', 'B', 'C'] });
    assert.deepEqual(g1.after.m1, ['A', 'B', 'C']); assert.deepEqual(g1.before.m1, ['B', 'C', 'A']);
    assert.deepEqual(g2.after.m1, ['B', 'C', 'A']); assert.deepEqual(g2.before.m1, ['B', 'A']);
    assert.equal(g1.moved, 1); assert.equal(g2.added, 1);
    // 제목으로 적힌 변경 → 발부 뒤 ID 로 바뀐 일감과 한 줄로 이어진다
    const plan = { ...PLAN, changes: [{ at: at(5), hub: 'm1', item: '발부된 일감', from: 2, to: 1, kind: 'up' }] };
    const t = plain(renderDetail(model({ plan }), { ...initialState(), view: 'detail', sec: 'changes' }, { W: 130 }).lines);
    assert.equal(t.filter((l) => l.includes('M1-1212-F')).length, 2); assert.equal(t.filter((l) => /^ +m1 +1 +첫 번째 일감 +M1-1212-F/.test(l)).length, 1);
  });
});

describe('p / x 요청', () => {
  it('p → 미배정 맨 앞 ◌ + 바뀐 순서 1줄 + 보관함에서 빠짐 · 두 번 눌러도 1건', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'req-')), 'a', 'r.jsonl');
    appendRequest(makeRequest('pull', REQS[0], NOW), path);
    appendRequest(makeRequest('pull', REQS[0], NOW + 5), path);
    const plan = applyRequests(PLAN, readRequests(path));
    const un = hubOf(model({ plan }), 'unassigned').held;
    assert.deepEqual(un.map((h) => h.req_ids[0] || h.title), ['R018', '허브 미정 일감']);
    assert.equal(plan.changes.length, PLAN.changes.length + 1);
    assert.deepEqual([plan.changes.at(-1).from, plan.changes.at(-1).to, plan.changes.at(-1).kind], ['보관함', 1, 'new']);
    assert.ok(!model({ plan }).archive.rows.some((r) => r.id === 'R018'));
    assert.equal(PLAN.held.length, 6, '원본 불변');
  });
  it('--plan-apply: plan.json 에 옮기고 같은 요청은 다시 안 옮긴다 · 오케가 ◌ 를 지워도 되살아나지 않는다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'apply-')); mkdirSync(join(dir, 'ledger'));
    const f = join(dir, 'ledger/plan.json'); const path = join(dir, 'r.jsonl');
    writeFileSync(f, JSON.stringify(PLAN));
    appendRequest(makeRequest('pull', REQS[0], NOW), path); appendRequest(makeRequest('close', REQS[1], NOW), path);
    assert.equal(applyRequestsToFile(dir, { path, nowMs: NOW }), 2);
    const saved = JSON.parse(readFileSync(f, 'utf8'));
    assert.deepEqual(validatePlan(saved), []);
    assert.ok(saved.held.some((h) => h.req_ids.includes('R018'))); assert.equal(saved.close_proposals[0].req_id, 'R045');
    assert.equal(applyRequestsToFile(dir, { path }), 0);
    saved.held = []; saved.changes = [];
    assert.deepEqual(applyRequests(saved, readRequests(path)).held, []);
  });
  it('tower 는 리포 안 plan.json 을 직접 쓰지 않는다 (러너 폴더에 쓰면 러너 pull 이 멈춤)', () => {
    const src = readFileSync(join(ROOT, 'scripts/tower.mjs'), 'utf8');
    assert.equal(src.split('applyRequestsToFile(').length - 1, 1, '--plan-apply 한 곳만');
    assert.ok(!/writeFileSync/.test(src));
  });
});

describe('허브 큐', () => {
  it('예상: 넘으면 노랑 · 2배 빨강 · 예상 없으면 60분부터 빨강', () => {
    assert.equal(elapsedLevel(30, 30), ''); assert.equal(elapsedLevel(31, 30), 'yellow');
    assert.equal(elapsedLevel(59, 30), 'yellow'); assert.equal(elapsedLevel(60, 30), 'red');
    assert.equal(elapsedLevel(59, null), ''); assert.equal(elapsedLevel(60, null), 'red');
    const line = renderMain(model(), { W: 130 }).find((l) => l.includes('└ 지금') || l.includes('37 /'));
    assert.match(line, /\x1b\[33m {3}37 \/ {2}30분/);
  });
  it('실제 모델은 claim note 가 먼저 (all.json 허브 기본값보다)', () => {
    assert.equal(hubOf(model(), 'm1').running.model, 'opus');
    assert.equal(buildRunning({ h: { current: 'X', started_at: at(1), model: 'sonnet', expected_min: 20 }, nowMs: NOW }).expectedMin, 20);
  });
  it('허브가 비었는데 60초 넘게 안 빠지면 빨강 · 허브가 바쁘면 아님', () => {
    const m = model();
    assert.equal(hubOf(m, 'm2').issued[0].stuck, true); assert.equal(hubOf(m, 'm1').issued[0].stuck, false);
    const ls = renderMain(m, { W: 130 });
    assert.ok(ls.some((l) => l.includes('\x1b[31m[\x1b[0m') && l.includes('\x1b[31m M2-1212-C'))); assert.ok(ls.some((l) => stripAnsi(l).includes('■ m2 비어 있는데')));
    assert.equal(hubOf(model({ issued: { m2: [{ id: 'M2-1212-C', title: '', ageSec: 60 }] } }), 'm2').issued[0].stuck, false);
  });
  it('오케 보유 칩은 허브당 2개 + `+N` · 기다리는 것은 줄이지 않는다 · 오케 직접/미배정 줄', () => {
    for (const W of WIDTHS) {
      const t = plain(renderMain(model(), { W })).join('\n');
      assert.ok(t.includes('⟵ M3-1212-A 가 머지되고 Kyu 가 실기를 끝내면┊'), `폭 ${W}`);
      assert.ok(!t.includes('세 번째 일감')); assert.match(t, /┊ \+1/);
      assert.match(t, /오케 직접 {2}┊◌ \? 원장 반영/); assert.match(t, /미배정 {5}┊◌ \? 허브 미정 일감/);
    }
  });
  it('멈춤 이유는 다음 줄에 풀어 쓴다', () => {
    const r = buildRunning({ h: { current: 'M0-1212-A', started_at: at(9), stuck: { kind: 'api_error', line: 'API Error 529', since: at(3) } }, nowMs: NOW });
    assert.equal(r.level, 'red');
    assert.match(plain(renderMain(model({ running: { m0: r }, issued: {} }), { W: 112 })).join('\n'), /이유: .*529/);
  });
});

describe('보관함', () => {
  it('살아 있는 것만 — 완료·감사 이미 됨/낡음·보유 중 제외 · ★ 먼저 · 우선순위순', () => {
    assert.deepEqual(model().archive.rows.map((r) => r.id), ['R018', 'R053', 'R025', 'R045']);
    const r = model().archive.rows[0];
    assert.deepEqual([r.star, r.size, r.verdict, r.days, r.redot, r.audit.bundle, r.audit.line], [1, 'M', '살아 있음', 12, 2, 'V', 6]);
  });
  it('10일부터 노랑', () => {
    const st = { ...initialState(), view: 'detail', sec: 'archive', row: 3 };
    const ls = renderDetail(model(), st, { W: 130 }).lines;
    assert.match(ls.find((l) => l.includes('R018')), /\x1b\[33m {1}12일/);
    assert.doesNotMatch(ls.find((l) => l.includes('R025')), /\x1b\[33m +3일/);
  });
  it('감사 없이 reqs 에 폐기·동결이 있어도 보관함에 안 나옴 (닫힘 = #249 체커와 같은 값)', () => {
    const reqs = [...REQS, req('R090', { state_manual: '폐기' }), req('R091', { state_manual: '동결' }), req('R092', { state_manual: '대체됨' })];
    const ids = buildArchive({ reqs, audit: AUDIT, plan: PLAN, nowMs: NOW }).rows.map((r) => r.id);
    for (const id of ['R090', 'R091', 'R092']) assert.ok(!ids.includes(id), id);
    assert.ok(ids.includes('R018'));
  });
  it('요구 목록(reqs-view) 도 같은 닫힘 목록을 쓴다', () => {
    assert.deepEqual([...CLOSED_STATES].sort(), ['대체됨', '완료', '동결', '폐기'].sort());
    for (const st of CLOSED_STATES) assert.ok(isClosed(st) && isArchiveExcluded(st), st);
    assert.ok(isArchiveExcluded('실기') && !isClosed('실기'));
  });
  it('결정 대기(◆) 요구는 ★ 후보가 아님', () => {
    const plan = { ...PLAN, kyu_todo: [...PLAN.kyu_todo, { kind: '결정', title: '답 필요', what: '', how: '', req_ids: ['R018'], kyu_quote: '' }] };
    const r = buildArchive({ reqs: REQS, audit: AUDIT, plan, nowMs: NOW }).rows.find((x) => x.id === 'R018');
    assert.equal(r.star, null);
  });
  it('요구 상세: 판정·근거 파일:줄·묶음·Kyu 원문', () => {
    const t = plain(renderDetail(model(), { ...initialState(), view: 'req', sec: 'archive', reqId: 'R018' }, { W: 112 }).lines).join('\n');
    for (const w of ['살아 있음', 'app.js:261', 'ledger/audit-reqs-x.md:6', 'R018 원문', '★1 다음 후보']) assert.ok(t.includes(w), w);
  });
});

describe('키', () => {
  const press = (st, keys, m = model()) => keys.reduce((s, k) => applyKey(s, k, m).state, st);
  it('↑↓ 섹션 이동(끝에서 멈춤) · 파란 띠는 고른 섹션 한 줄에만', () => {
    let st = initialState(); assert.equal(st.sec, 'todo');
    st = press(st, ['\x1b[A', '\x1b[A']); assert.equal(st.sec, 'head');
    for (const sec of SECTIONS) {
      const band = renderMain(model({ problems: PROBLEMS }), { W: 130, sel: sec }).filter((l) => l.includes('\x1b[44'));
      assert.equal(band.length, 1, sec);
    }
    assert.equal(press(st, Array(20).fill('\x1bOB')).sec, 'archive');
  });
  it('Enter·f = 상세 · Esc = 뒤로 (요구 상세 → 보관함 → 첫 화면) · 모든 섹션 상세가 그려진다', () => {
    for (const k of ['\r', 'f']) assert.equal(press(initialState(), [k]).view, 'detail');
    for (const sec of SECTIONS) for (const W of WIDTHS) assert.ok(renderScreen(model(), { ...initialState(), view: 'detail', sec }, { W }).length > 2);
    let st = press({ ...initialState(), sec: 'archive' }, ['\r', '\x1b[B', '\r']);
    assert.deepEqual([st.view, st.reqId], ['req', 'R053']);
    st = press(st, ['\x1b']); assert.deepEqual([st.view, st.row], ['detail', 1]);
    st = press(st, ['\x1b']); assert.deepEqual([st.view, st.sec], ['main', 'archive']);
  });
  it('p·x 는 보관함에서만 · r·q·/', () => {
    const m = model();
    const a = press({ ...initialState(), sec: 'archive' }, ['\r']);
    assert.deepEqual([applyKey(a, 'p', m).action, applyKey(a, 'p', m).req.id], ['pull', 'R018']);
    assert.equal(applyKey(a, 'x', m).action, 'close');
    assert.equal(applyKey(initialState(), 'p', m).action, null);
    assert.equal(applyKey(initialState(), 'r', m).action, 'refresh'); assert.equal(applyKey(a, 'q', m).action, 'quit'); assert.equal(applyKey(initialState(), '/', m).action, 'search');
  });
  it('분류 탭은 한 바퀴 돈다 · 뭉쳐 들어온 키를 나눈다', () => {
    const a = press({ ...initialState(), sec: 'archive' }, ['\r', '\x1b[D']);
    assert.equal(a.tab, 3); assert.equal(press(a, ['\t']).tab, 0);
    assert.deepEqual(splitKeys('\x1b[B\x1bOBf\x1b[5~\x1b'), ['\x1b[B', '\x1bOB', 'f', '\x1b[5~', '\x1b']);
  });
  it('상세 스크롤은 끝에서 멈추고 제목·키 안내는 남는다', () => {
    const st = { ...initialState(), view: 'detail', sec: 'todo', scroll: 999 };
    const ls = plain(renderScreen(model(), st, { W: 112, H: 8 }));
    assert.equal(ls.length, 8); assert.match(ls[0], /Kyu 할 일/); assert.match(ls.at(-1), /Esc 뒤로/); assert.ok(st.scroll < 20);
  });
});

describe('정렬', () => {
  it('row(): 한글·기호·긴 글이 섞여도 열 시작이 같다', () => {
    const starts = ['가나다라마바사', 'ab', '●★◆…', ''].map((t) => { const s = stripAnsi(row([[t, 8], ['|', 1], ['7', 5, { right: true }], ['|', 1]])); return [displayWidth(s.slice(0, s.indexOf('|'))), displayWidth(s.slice(0, s.lastIndexOf('|')))].join(); });
    assert.deepEqual(new Set(starts), new Set(['12,22']));
  });
  const colOf = (line, token) => { const i = line.indexOf(token); assert.ok(i >= 0, `${token} 없음: ${line}`); return displayWidth(line.slice(0, i)); };
  const same = (pairs, what) => assert.equal(new Set(pairs.map(([l, t]) => colOf(l, t))).size, 1, `${what}: ${pairs.map(([l, t]) => colOf(l, t))}`);

  for (const W of WIDTHS) {
    it(`폭 ${W}: 모든 줄이 폭 안 · 표마다 열 시작 위치가 같다`, () => {
      const m = model();
      const main = plain(renderMain(m, { W }));
      const arc = plain(renderDetail(m, { ...initialState(), view: 'detail', sec: 'archive' }, { W }).lines);
      for (const sec of SECTIONS) for (const l of [...main, ...plain(renderDetail(m, { ...initialState(), view: 'detail', sec }, { W }).lines)]) assert.ok(displayWidth(l) < W, `${displayWidth(l)} ${l}`);
      const runs = main.filter((l) => l.includes('└ 지금'));
      assert.equal(runs.length, 2);
      same(runs.map((l) => [l, ' / ']), '경과/예상'); same(runs.map((l) => [l, '작업 중']), '상태'); same([[runs[0], 'tower'], [runs[1], '짧은 일']], '이름');
      same([[main.find((l) => l.includes('◆실기')), '같은 순서'], [main.find((l) => l.includes('◆결정')), '답 한 줄']], '할 일');
      same(main.filter((l) => /\d\d:\d\d {2}m1/.test(l)).map((l) => [l, ' → ']).slice(0, 2), '바뀐 순서');
      const rows = Object.fromEntries(['R018', 'R053', 'R045', 'R025'].map((id) => [id, arc.find((l) => l.includes(` ${id} `))]));
      same(Object.entries(rows).map(([id, l]) => [l, ` ${id} `]), '요구');
      same([[rows.R018, 'P1'], [rows.R053, 'P0'], [rows.R045, 'P2']], '우선순위');
      same([[rows.R018, '살아 있음'], [rows.R053, '감사 전'], [rows.R025, '보류']], '감사');
      same([[rows.R018, '설계심'], [rows.R053, 'storeport'], [rows.R045, '방법론']], '분류');
      same([[rows.R018, '바뀐'], [rows.R053, 'R053 제목'], [rows.R045, 'method v2']], '제목');
      // 날수 = 오른쪽 정렬 → '일' 의 위치가 같다
      same(Object.values(rows).map((l) => [l, l.match(/\d일/)[0].slice(1) + '  ']), '묵은 날');
    });
    it(`폭 ${W}: 스냅샷`, () => {
      const m = model();
      const text = [...plain(renderMain(m, { W, footer: '  키 안내' })), '=== 보관함', ...plain(renderDetail(m, { ...initialState(), view: 'detail', sec: 'archive' }, { W }).lines), '=== 바뀐 순서', ...plain(renderDetail(m, { ...initialState(), view: 'detail', sec: 'changes' }, { W }).lines)].join('\n') + '\n';
      const f = join(HERE, 'fixtures/tower-v4', `screen-${W}.txt`);
      if (process.env.UPDATE_SNAPSHOT) writeFileSync(f, text);
      assert.equal(text, readFileSync(f, 'utf8'));
    });
  }
  it('pinColumns: 폭이 갈리는 글자 뒤마다 계산한 열로 커서 이동 · 폭 밖으로는 안 넘친다', () => {
    assert.equal(pinColumns('abc 가나'), 'abc 가나');
    assert.equal(pinColumns('●a…b', 10), '● \x1b[3Ga… \x1b[6Gb');
    assert.equal(pinColumns('ab●', 4), 'ab●\x1b[5G');
    assert.equal(pinColumns('\x1b[31m●\x1b[0mx', 9), '\x1b[31m● \x1b[3G\x1b[0mx');
  });
  it('wrapWidth: 글자를 잃지 않고 폭을 지킨다', () => {
    const s = '가나다 라마바사아자차카타파하 abc def';
    const ls = wrapWidth(s, 10);
    assert.ok(ls.every((l) => displayWidth(l) <= 10)); assert.equal(ls.join('').replace(/ /g, ''), s.replace(/ /g, ''));
  });
});

describe('화면 높이', () => {
  it('넘치면 CI 큐를 제목 1줄로 접는다', () => {
    const full = plain(renderMain(model(), { W: 130 }));
    const folded = plain(renderMain(model(), { W: 130, H: full.length - 1 }));
    assert.ok(full.some((l) => l.includes('storeport-heavy'))); assert.ok(!folded.some((l) => l.includes('storeport-heavy')));
    assert.ok(folded.some((l) => l.includes('CI 큐 (SH 0')));
  });
});

describe('예상분 파싱', () => {
  it('queue 머리 첫 10줄만 · 실제 큐 파일', () => {
    assert.equal(parseExpectedMin('M1\n모델: opus\n예상: 60분\n'), 60); assert.equal(parseExpectedMin('M1\n예상 : 45'), 45);
    assert.equal(parseExpectedMin('M1\n예상: 0분'), null); assert.equal(parseExpectedMin(null), null); assert.equal(parseExpectedMin(`${'x\n'.repeat(10)}예상: 5분`), null);
    assert.equal(parseExpectedMin(readFileSync(join(ROOT, 'queue/m1/M1-1212-E.md'), 'utf8')), 60);
  });
});

describe('문제 섹션 (M1-1212-G)', () => {
  it('0 이면 화면에도 커서 이동에도 없다 · 있으면 머리와 Kyu 할 일 사이', () => {
    assert.ok(!visibleSections(model()).includes('problems'));
    assert.ok(!plain(renderMain(model(), { W: 130 })).some((l) => l.startsWith('─ 문제')));
    assert.equal(applyKey(initialState(), '\x1b[A', model()).state.sec, 'head');
    const m = model({ problems: PROBLEMS });
    const st = applyKey(initialState(), '\x1b[A', m).state;
    assert.equal(st.sec, 'problems'); assert.equal(applyKey(st, '\x1b[A', m).state.sec, 'head');
    assert.equal(applyKey(st, '\r', m).state.view, 'detail');
    // 고른 사이에 문제가 다 풀리면 ↑↓ 가 멈추지 않는다
    assert.equal(applyKey(st, '\x1b[B', model()).state.sec, 'head');
  });
  it('다른 기기가 맡은 허브가 머리줄에 보인다 (M2-1212-I)', () => {
    const head = plain(renderScreen(model({ extra: { deviceLines: [{ text: 'R0 = iMac 1분 전 · 메모리 5.2/16GB', stale: false }] } }), initialState(), { W: 112 })).join('\n');
    assert.match(head, /R0 = iMac 1분 전 · 메모리 5\.2\/16GB/);
  });
  it('첫 화면 3건 + 나머지 수 · 상세는 전부 (무엇 · 어디 · 언제 · 풀 사람) · 긴 글도 안 잘림', () => {
    const m = model({ problems: PROBLEMS });
    for (const W of WIDTHS) {
      const main = plain(renderMain(m, { W }));
      assert.equal(main.filter((l) => l.startsWith('  ■')).length, 3); assert.ok(main.some((l) => l.includes('+1  (Enter')));
      const d = plain(renderDetail(m, { ...initialState(), view: 'detail', sec: 'problems' }, { W }).lines);
      assert.equal(d.filter((l) => l.startsWith('  ■')).length, 4);
      assert.ok(d.some((l) => /m1 허브 +12-11 11:30 +Kyu/.test(l))); assert.ok(d.some((l) => /plan\.json +지금 +오케/.test(l)));
      assert.ok(d.join('').replace(/ /g, '').includes('끝'));
      for (const l of [...main, ...d]) assert.ok(displayWidth(l) < W);
    }
  });
  for (const W of WIDTHS) it(`폭 ${W}: 문제·낡은 계획·조건 충족 스냅샷`, () => {
    const plan = { ...PLAN, held: PLAN.held.map((h) => (h.title === '두 번째 일감' ? { ...h, met: true } : h)) };
    const m = model({ plan, problems: PROBLEMS, extra: { planStaleMin: 42, queueAt: at(3), runnerStr: 'runner v8.11.7 → v8.11.9 막힘(시험 실패) · 1분 전' } });
    const text = [...plain(renderMain(m, { W })), ...['problems', 'head'].flatMap((sec) => ['=== ' + sec, ...plain(renderDetail(m, { ...initialState(), view: 'detail', sec }, { W }).lines)])].join('\n') + '\n';
    for (const w of ['막힘(시험 실패) · 1분 전', '계획 갱신 안 됨 42분', '풀림 — 발부할 차례']) assert.ok(text.split('=== problems')[0].includes(w), w);
    const f = join(HERE, 'fixtures/tower-v4', `problems-${W}.txt`);
    if (process.env.UPDATE_SNAPSHOT) writeFileSync(f, text);
    assert.equal(text, readFileSync(f, 'utf8'));
  });
});

describe('낡은 계획 감지 (M1-1212-G)', () => {
  const add = (id, o = {}) => ({ id, hub: 'm3', at: at(5), quote: '고쳐줘', ...o });
  it('새 queue 파일 → "새로 → 바로 발부" · 오케가 이미 적은 것은 하나만', () => {
    const plan = { ...PLAN, held: [{ id: 'M1-1212-Q', title: '제목 일감', hub: 'm1', order: 1, req_ids: [] }], changes: [
      { at: at(1), hub: 'm1', item: 'M1-1212-P', from: '새로', to: '바로 발부', kind: 'dispatch' },
      { at: at(1), hub: 'm1', item: '제목 일감', from: 1, to: '바로 발부', kind: 'dispatch' },
      { at: at(1), hub: 'm3', item: 'M3-1212-C', from: 2, to: 1, kind: 'up' }] };
    const out = mergeQueueAdds(plan, [add('M1-1212-P'), add('M1-1212-Q'), add('M3-1212-C')]).changes.slice(3);
    assert.deepEqual(out.map((c) => [c.item, c.from, c.to, c.kyu_quote]), [['M3-1212-C', '새로', '바로 발부', '고쳐줘']]);
  });
  it('원장 대사의 첫 Kyu 인용만', () => {
    assert.equal(firstKyuQuote('M1\n원장 대사: 감사 "x" · Kyu 08:55 — "할일도 안 됨 · 고쳐줘" · 오케 "y"'), '할일도 안 됨 · 고쳐줘');
    assert.equal(firstKyuQuote('M1\n원장 대사: 없음'), ''); assert.equal(firstKyuQuote(null), '');
  });
  it('Kyu 할 일: 요구가 모두 닫혔을 때만 숨김', () => {
    const t = (title, ...req_ids) => ({ kind: '실기', title, req_ids });
    const plan = { ...PLAN, kyu_todo: [t('닫힘', 'R001', 'R002'), t('섞임', 'R001', 'R003'), t('요구 없음'), t('모르는 요구', 'R999')] };
    const reqs = [req('R001', { state_manual: '완료' }), req('R002', { state_manual: '동결' }), req('R003', { state_manual: '실기' })];
    assert.deepEqual(hideClosedTodos(plan, reqs).kyu_todo.map((x) => x.title), ['섞임', '요구 없음', '모르는 요구']);
  });
  it('오케 보유: 적힌 ID 가 모두 끝나야 충족 · 머지 대기는 머지만 · Kyu 행동 대기는 그대로', () => {
    const met = (waiting_for) => !!markMetConditions({ ...PLAN, held: [{ title: 'x', waiting_for }] }, { isDone: (id) => id === 'M3-1212-B', mergedIds: new Set(['M1-1212-E']) }).held[0].met;
    assert.ok(met('M3-1212-B 가 PR 을 열면')); assert.ok(met('M1-1212-E 가 머지되면')); assert.ok(met('M3-1212-B · M1-1212-E 끝나면'));
    assert.ok(!met('M3-1212-B · M3-1212-C 끝나면')); assert.ok(!met('M3-1212-B 가 머지되면'));
    assert.ok(!met('M1-1212-E 머지되고 Kyu 가 실기를 끝내면')); assert.ok(!met('토요일(12-12) 저녁')); assert.ok(!met(undefined));
    const ls = plain(renderMain(model({ plan: { ...PLAN, held: [{ title: 'x', hub: 'm1', order: 1, req_ids: [], waiting_for: 'M3-1212-B 가 PR 을 열면', met: true }] } }), { W: 130 }));
    assert.equal(ls.filter((x) => x.includes('풀림 — 발부할 차례')).length, 1); assert.ok(!ls.some((x) => x.includes('┊◌ x')), '풀린 것은 허브 칩에서 빠진다');
  });
  it('계획이 마지막 queue 커밋보다 오래되면 나이를 낸다', () => {
    assert.equal(planStaleMin({ updated_at: at(42) }, at(3), NOW), 42);
    assert.equal(planStaleMin({ updated_at: at(2) }, at(3), NOW), null); assert.equal(planStaleMin({ updated_at: null }, at(3), NOW), null);
  });
  it('러너 줄: 같으면 없음 · 지금 main 파일이 떨어졌으면 막힘 · 아니면 대기', () => {
    const runner = { version: 'v8.11.9', sha: 'a' };
    assert.equal(runnerUpdateNote('v8.11.9', { runner }, true), null); assert.equal(runnerUpdateNote(null, { runner }, true), null);
    assert.equal(runnerUpdateNote('v8.11.7', { runner, blocked: { sha: 'a' } }, true).text, '→ v8.11.9 막힘(시험 실패)');
    assert.equal(runnerUpdateNote('v8.11.7', { runner, blocked: { sha: '옛것' } }, true).text, '→ v8.11.9 대기(허브 사용 중)');
    assert.equal(runnerUpdateNote('v8.11.7', { runner, blocked: null }, false).text, '→ v8.11.9 대기(곧 설치)');
  });
  it('origin/main 기록에서 사실을 읽는다 · 같은 커밋이면 다시 안 읽는다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'facts-'));
    const g = (args, env = {}) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, ...env } });
    g(['init', '-q', '-b', 'main']);
    for (const d of ['queue/m3', 'queue/t0', 'scripts', 'events']) mkdirSync(join(dir, d), { recursive: true });
    writeFileSync(join(dir, 'queue/m3/M3-1212-C.md'), 'M3-1212-C\n원장 대사: Kyu "한글 인용"\n'); writeFileSync(join(dir, 'queue/t0/T0-1212-A.md'), 'x');
    const src = "const RUNNER_VERSION = 'v9.1.0';\n";
    writeFileSync(join(dir, 'scripts/hub-runner-install.sh'), 'TARGET_RUNNER="${TARGET:-hub-runner-v9.1.mjs}"\n'); writeFileSync(join(dir, 'scripts/hub-runner-v9.1.mjs'), src);
    const sha = createHash('sha256').update(src).digest('hex');
    writeFileSync(join(dir, 'events/runner-selfupdate-blocked-2026-12-12T01-37-23-956Z.md'), `러너: v9.0.0\n사유: preflight 실패 · stage=selftest:--selftest-abc\n원 sha: ${sha}\n`);
    g(['add', '.']); g(['commit', '-qm', 'fix: M3-1212-B — 고침 (#9)']); g(['update-ref', 'refs/remotes/origin/main', 'HEAD']);
    const f = readRelayFacts(dir);
    assert.deepEqual(f.queueAdds.map((q) => [q.id, q.hub, q.quote]), [['M3-1212-C', 'm3', '한글 인용']]);
    assert.ok(f.queueAt); assert.ok(f.mergedIds.has('M3-1212-B')); assert.deepEqual(f.runner, { version: 'v9.1.0', sha });
    assert.deepEqual([f.blocked.test, f.blocked.version, f.blocked.atMs], ['abc', 'v9.0.0', Date.parse('2026-12-12T01:37:23.956Z')]);
    assert.match(runnerUpdateNote('v9.0.0', f, false).text, /막힘/);
    assert.equal(readRelayFacts(dir), f);
    const none = readRelayFacts(mkdtempSync(join(tmpdir(), 'nogit-')));
    assert.deepEqual([none.queueAdds, none.queueAt, none.runner, none.blocked], [[], null, null, null]);
  });
  it('얕은 clone: 끝 커밋이 모든 큐 파일을 새것처럼 보여도 세지 않고, 파일마다 git 을 띄우지 않는다 (M0-1213-N)', () => {
    const src = mkdtempSync(join(tmpdir(), 'full-'));
    const g = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    g(src, 'init', '-q', '-b', 'main');
    mkdirSync(join(src, 'queue/m1'), { recursive: true });
    const put = (id) => writeFileSync(join(src, `queue/m1/${id}.md`), `${id}\n원장 대사: Kyu "${id} 인용"\n`);
    for (let i = 0; i < 26; i++) put(`M1-1101-${String.fromCharCode(65 + i)}`);
    g(src, 'add', '.'); g(src, 'commit', '-qm', '옛 일감');
    for (const id of ['M1-1213-A', 'M1-1213-B', 'M1-1213-C']) { put(id); g(src, 'add', '.'); g(src, 'commit', '-qm', id); }
    const dir = join(mkdtempSync(join(tmpdir(), 'shallow-')), 'c');
    execFileSync('git', ['clone', '-q', '--depth', '3', `file://${src}`, dir], { stdio: 'ignore' }); // 끝 커밋 = M1-1213-A
    const calls = [];
    const git = (args) => { calls.push(args); try { return g(dir, ...args); } catch { return ''; } };
    const f = readRelayFacts(dir, { git });
    assert.deepEqual(f.queueAdds.map((q) => [q.id, q.quote]), [['M1-1213-C', 'M1-1213-C 인용'], ['M1-1213-B', 'M1-1213-B 인용']]);
    assert.equal(calls.filter((c) => c[0] === 'show' && /queue\//.test(c[1])).length, 0);
  });
  it('첫 화면: 자료를 읽는 동안 안내 줄이 먼저 뜨고, 읽기가 터지면 이유를 보인다 (M0-1213-N)', () => {
    const src = readFileSync(join(ROOT, 'scripts/tower.mjs'), 'utf8');
    const boot = src.slice(src.lastIndexOf("exitIfSelfChanged('boot')"));
    assert.ok(boot.indexOf('tower 자료 읽는 중') > 0 && boot.indexOf('tower 자료 읽는 중') < boot.indexOf('await tick('));
    assert.match(src, /catch \(e\) \{[^}]*if \(!_lastRenderData\) renderDiff\(\[`[^`]*tower 자료 읽기 오류/);
  });
  it('plan.json 의 "1번째 → 2번째" · reorder 를 올림/밀림으로 읽는다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'reorder-'));
    const r = readPlan(dir, { gitShow: () => JSON.stringify({ ...PLAN, changes: [{ at: at(1), hub: 'm1', item: 'A', from: '1번째', to: '2번째', kind: 'reorder' }] }) });
    assert.deepEqual(r.errors, []); assert.deepEqual([r.plan.changes[0].from, r.plan.changes[0].to, r.plan.changes[0].kind], [1, 2, 'down']);
  });
});

// M1-1212-H — Air 메모리 한 줄 · 계획 어긋남 문제 줄
describe('Air 메모리 한 줄 (M1-1212-H)', () => {
  const MEM = (o) => ({ total_gb: 16, used_gb: 6.9, used_with_cache_gb: 11.1, swap_used_gb: 0, pressure: 'normal', ...o });
  const lineOf = (mem, W = 130) => renderMain(model({ extra: { mem: memLine(mem, { peak: { used_gb: 9.6 }, parts: [{ name: '설계심', mb: 2048 }] }) } }), { W });
  it('머리 바로 아래 한 줄 · 폭 112/130/160 모두 잘리지 않음', () => {
    for (const W of WIDTHS) {
      const ls = lineOf(MEM({}), W);
      const i = ls.findIndex((l) => stripAnsi(l).includes('Air 메모리'));
      assert.ok(i > 0 && i < 6, `W=${W} 위치 ${i}`);
      assert.match(stripAnsi(ls[i]), /Air 메모리 실사용 6\.9\/16GB \(캐시 포함 11\.1\) · 압박 normal · 스왑 0GB · 오늘 최고 9\.6GB · 설계심 2G/);
      assert.ok(displayWidth(ls[i]) < W);
    }
  });
  it('색: 정상=흐림(사용량이 높아도) · 노랑(warn/스왑0.5GB+/읽기 실패) · 빨강(critical)', () => {
    const color = (mem) => lineOf(mem).find((l) => stripAnsi(l).includes('Air 메모리'));
    assert.doesNotMatch(color(MEM({})), /\x1b\[3[13]m/);
    assert.match(color(MEM({ pressure: 'warn' })), /\x1b\[33m/);
    assert.doesNotMatch(color(MEM({ used_gb: 15.9 })), /\x1b\[3[13]m/);
    assert.match(color(MEM({ swap_used_gb: 1.3 })), /\x1b\[33m/);
    assert.match(color(MEM({ pressure: null })), /\x1b\[33m.*메모리 읽기 실패/);
    assert.match(color(MEM({ pressure: 'critical' })), /\x1b\[31m/);
  });
  it('all.json 이 없으면(model.mem 없음) 줄이 안 생김', () => {
    assert.equal(renderMain(model(), { W: 130 }).some((l) => stripAnsi(l).includes('Air 메모리')), false);
  });
  it('계획 어긋남 N 이 문제 섹션에 노랑으로 표시', () => {
    const p = driftProblem({ at: new Date(NOW).toISOString(), items: [{ msg: '보유 줄 기다림 끝남' }, { msg: 'b' }] }, NOW);
    const t = plain(renderMain(model({ problems: [p] }), { W: 130 })).join('\n');
    assert.match(t, /문제 \(1\)/); assert.match(t, /계획 어긋남 2 — 보유 줄 기다림 끝남 외/);
  });
});
