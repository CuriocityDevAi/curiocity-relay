// M2-1213-AA — 보유 조건 풀기 · Kyu 할 일 계산 · 낡은 손 기록 숨김 · CI 거짓 경보
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conditionsOf, evalHeld, heldPrRefs, prRefsIn, reportVerdict, resolveHeld, reviewsByPr, waitingOnErrors } from '../watch/held-conditions.mjs';
import { DEPLOY_WAIT, computeKyuTodo, handWait, kyuCheckItems, pairKyuEvents, parseKyuEvents } from '../watch/kyu-todo.mjs';
import { buildPrQuery, getPrTruth, ghErrorReason, parsePrResponse, refreshPrTruth } from '../watch/pr-truth.mjs';
import { handAgeMin, hideStaleHand, mergeQueueAdds, trustChangeTimes } from '../watch/plan-freshness.mjs';
import { applyRequests, emptyPlan, readPlan } from '../watch/plan.mjs';
import { buildHubs, initialState, renderDetail, renderMain } from '../watch/tower-v4.mjs';
import { EXPORT_MAX_BYTES, buildExport, scrub, writeExport } from '../watch/tower-export.mjs';
import { stripAnsi } from '../watch/text-width.mjs';
import { ciLogLeaking, computeCiSummaryAlerts } from '../tower.mjs';

const NOW = Date.parse('2026-12-13T17:30:00+07:00');
const at = (min) => new Date(NOW - min * 60_000).toISOString();
const facts = (o = {}) => ({
  nowMs: NOW, prAtMs: NOW, mergedIds: new Set(['M0-1213-R']), reviews: new Map(),
  prs: new Map([['storeport#579', { state: 'OPEN', ci: 'PENDING' }], ['storeport#576', { state: 'MERGED', ci: 'SUCCESS' }], ['fork#360', { state: 'OPEN', ci: 'SUCCESS' }], ['relay#1', { state: 'CLOSED', ci: null }]]),
  taskState: (id) => ({ 'M1-1213-W': 'done', 'M3-1213-S': 'started', 'M2-1213-B': 'blocked', 'M2-1213-Q': 'queued' }[id] || null), ...o,
});
const on = (...waiting_on) => evalHeld({ title: 'x', waiting_on }, facts());
const text = (waiting_for, o) => evalHeld({ title: 'x', waiting_for }, facts(o));

describe('보유 조건 풀기 (B)', () => {
  it('waiting_on 칸: PR · 일감이 모두 끝나야 풀림 · 추정 아님', () => {
    assert.deepEqual(on({ pr: 'storeport#576' }, { task: 'M1-1213-W' }), { state: 'met', estimated: false, label: 'storeport #576 머지됨 · M1-1213-W 착지' });
    assert.equal(on({ pr: 'storeport#576' }, { task: 'M3-1213-S' }).state, 'pending');
  });
  it('아직이면 지금 상태를 보인다', () => {
    assert.equal(on({ pr: 'storeport#579' }).label, 'storeport #579 열림 · CI 도는 중');
    assert.equal(on({ pr: 'fork#360' }).label, 'fork #360 열림 · CI 초록 · 리뷰·머지 대기');
    assert.equal(on({ pr: 'relay#1' }).label, 'relay #1 머지 없이 닫힘'); assert.equal(on({ pr: 'relay#1' }).state, 'pending');
    assert.deepEqual(['M3-1213-S', 'M2-1213-B', 'M2-1213-Q', 'M9-1213-Z'].map((task) => on({ task }).label), ['M3-1213-S 진행 중', 'M2-1213-B 막힘', 'M2-1213-Q 대기 중', 'M9-1213-Z 발부 기록 없음']);
    const reviews = reviewsByPr([{ id: 'M1-1213-W', title: 'storeport #579 재리뷰 — 떠난 주문', running: true }, { id: 'M1-1213-X', title: 'storeport #579 고치기' }]);
    assert.equal(evalHeld({ waiting_on: [{ pr: 'storeport#579' }] }, facts({ reviews })).label, 'storeport #579 열림 · CI 도는 중 · 리뷰 중 M1-1213-W');
  });
  it('사람 조건은 나머지가 끝나도 풀림이 아니다', () => {
    assert.equal(on({ task: 'M1-1213-W' }, { human: 'Kyu 가 정하면' }).state, 'human');
    assert.equal(text('Kyu 가 러너 설정을 정하면').state, 'human'); assert.equal(text('M1-1213-W 뒤 실기 끝나면').state, 'human');
  });
  it('칸이 없으면 글에서 읽고 "추정" · 읽을 것이 없으면 글 조건', () => {
    assert.deepEqual(text('storeport #576 이 머지되면(같은 파일)'), { state: 'met', estimated: true, label: 'storeport #576 머지됨' });
    assert.equal(text('M1-1213-W 가 끝나면').state, 'met'); assert.equal(text('M0-1213-R 이 머지되면').state, 'met');
    assert.equal(text('M1-1213-W 가 머지되면').state, 'pending', '착지만으로 머지라 하지 않는다');
    assert.deepEqual(text('빈 허브가 생기면'), { state: 'text', estimated: false, label: '글 조건' });
    assert.equal(text('').state, 'none'); assert.equal(text(undefined).state, 'none');
  });
  it('글에 다른 조건이 더 있으면 일감이 끝나도 풀림이라 하지 않는다', () => {
    const r = text('M1-1213-W(#579 재리뷰)가 끝나고 설계심 일감이 M1 에 없으면');
    assert.deepEqual([r.state, r.label], ['text', 'M1-1213-W 착지 · 글 조건']);
    assert.equal(text('M1-1213-W 리뷰 APPROVE + CI 초록이면').state, 'text');
  });
  it('리포를 모르는 #번호 · 조회 실패 · 60분 넘은 조회 = 확인 불가 (풀림도 아님도 아님)', () => {
    assert.equal(text('#579 가 머지되면').state, 'unknown');
    assert.equal(text('storeport #579 머지', { prAtMs: null, prs: new Map() }).state, 'unknown');
    assert.equal(text('storeport #579 머지', { prAtMs: NOW - 61 * 60_000 }).state, 'unknown');
    assert.equal(text('storeport #576 머지', { prAtMs: NOW - 61 * 60_000 }).state, 'met', '머지는 되돌아가지 않는다');
  });
  it('글 속 번호: 리포 이름이 이어지는 동안만 그 리포', () => {
    assert.deepEqual(prRefsIn('storeport #574 #577 · fork #358'), { prs: ['storeport#574', 'storeport#577', 'fork#358'], bare: 0 });
    assert.deepEqual(prRefsIn('storeport 쪽은 그대로 두고 #12'), { prs: [], bare: 1 });
    assert.deepEqual(heldPrRefs({ held: [{ waiting_on: [{ pr: 'fork#360' }] }, { waiting_for: 'storeport #579 머지' }, { waiting_for: 'Kyu 가 storeport #1 을 보면' }] }), ['fork#360', 'storeport#579']);
  });
  it('waiting_on 꼴 검사 · 없으면 옛 꼴로 통과', () => {
    assert.deepEqual(waitingOnErrors(undefined), []); assert.deepEqual(waitingOnErrors([{ pr: 'storeport#1' }, { task: 'M1-0101-A' }, { human: '답' }]), []);
    for (const bad of ['x', [{ pr: '#1' }], [{ pr: 'abc#1' }], [{ task: 'W' }], [{ human: '' }], [{}], [null], [{ pr: 'storeport#1', task: 'M1-0101-A' }]]) {
      assert.equal(waitingOnErrors(bad).length, 1, JSON.stringify(bad)); assert.equal(evalHeld({ waiting_on: bad }, facts()).state, 'unknown', '대조 스크립트가 죽지 않는다');
    }
    assert.equal(conditionsOf({ waiting_on: [], waiting_for: 'M1-1213-W 뒤' }).estimated, true, '빈 칸이면 글을 읽는다');
  });
});

const ev = (type, id, o = {}) => ({ at: at(30), type, id, title: `${id} 제목`, ...o });
const jsonl = (...l) => l.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n');
const pr = (ref, body, min = 60) => ({ ref, title: `${ref} 제목`, body, mergedAt: at(min) });
const BODY = '## 요지\n- 설명\n## 확인 항목 (Kyu 실기)\n1. **현금**으로 결제\n   - 안쪽 줄\n2. 취소\n\n## 시험\n- 끝';

describe('Kyu 할 일 계산 (C)', () => {
  it('kyu-events: 짝이 맞으면 닫히고 열린 것만 · 다시 물으면 다시 열림 · 못 읽은 줄은 번호로', () => {
    const { events, bad } = parseKyuEvents(jsonl(ev('ask', 'Q1'), ev('answer', 'Q1'), '', ev('ask', 'Q2'), '{깨짐', ev('ask', 'Q3', { title: '' }), { at: 'x', type: 'ask', id: 'Q4', title: 't' }, ev('check_request', 'C1', { prs: ['#1'] })));
    assert.deepEqual(bad, [5, 6, 7, 8]);
    assert.deepEqual(pairKyuEvents(events).open.map((e) => e.id), ['Q2']);
    assert.deepEqual(pairKyuEvents([...events, { ...ev('ask', 'Q1'), prs: [] }]).open.map((e) => e.id), ['Q2', 'Q1']);
    assert.deepEqual(parseKyuEvents(''), { events: [], bad: [] });
  });
  it('PR 본문: 실기 절의 항목만 · "실기 없음" 과 이미 체크된 줄은 제외', () => {
    assert.deepEqual(kyuCheckItems(BODY), ['현금으로 결제', '취소']);
    assert.deepEqual(kyuCheckItems('## 배포 뒤 Kyu 확인\n- [ ] 하나\n- [x] 둘'), ['하나']);
    assert.deepEqual(kyuCheckItems('## 확인 항목 (기계 시험 · Kyu 실기 없음: 이유)\n- a'), []);
    assert.deepEqual(kyuCheckItems('## 부딪히는 점 (Kyu 확인용)\n- a'), []);
    assert.deepEqual(kyuCheckItems('## Kyu 실기\n```\n- 코드\n```\n없습니다'), []); assert.deepEqual(kyuCheckItems(null), []);
  });
  it('머지된 PR 의 실기 → 할 일 · "봤다" 기록 · 7일 지남 · 절 없음이면 빠짐', () => {
    const merged = [pr('storeport#1', BODY), pr('storeport#2', BODY, 8 * 1440), pr('fork#3', '## 시험\n- x'), pr('fork#4', BODY, 10)];
    const todo = (...l) => computeKyuTodo({ events: parseKyuEvents(jsonl(...l)).events, merged, nowMs: NOW }).map((t) => t.prs[0] || t.title);
    assert.deepEqual(todo(), ['fork#4', 'storeport#1']);
    assert.deepEqual(todo({ at: at(1), type: 'checked', prs: ['fork#4'] }), ['storeport#1']);
  });
  it('실기 요청은 같은 PR 의 자동 줄을 대신하고, 끝나면 둘 다 사라진다 · 결정이 맨 위', () => {
    const merged = [pr('storeport#1', BODY), pr('fork#4', BODY)];
    const run = (...l) => computeKyuTodo({ events: parseKyuEvents(jsonl(...l)).events, merged, nowMs: NOW }).map((t) => [t.kind, t.title]);
    const reqC = ev('check_request', 'C1', { prs: ['storeport#1', 'fork#4'] });
    assert.deepEqual(run(reqC, ev('ask', 'Q1')), [['결정', 'Q1 제목'], ['실기', 'C1 제목']]);
    assert.deepEqual(run(reqC, ev('checked', 'C1')), []);
    assert.deepEqual(run(reqC, { at: at(1), type: 'checked', prs: ['storeport#1', 'fork#4'] }), []);
  });
  it('손 기록과 다르면 계산 쪽 · 계산이 모르는 PR 이 하나라도 있으면 손 기록을 남긴다', () => {
    const merged = [pr('storeport#1', BODY)];
    const hand = (what) => ({ kind: '실기', title: `손 ${what}`, what });
    const run = (events, ...h) => computeKyuTodo({ events, merged, handTodo: h, nowMs: NOW }).filter((t) => t.src === '손 기록').map((t) => t.what);
    assert.deepEqual(run([], hand('storeport #1 머지됨'), hand('storeport #1 #9'), hand('PR 없음')), ['storeport #1 #9', 'PR 없음']);
    assert.deepEqual(run(parseKyuEvents(jsonl({ at: at(1), type: 'checked', prs: ['storeport#1'] })).events, hand('storeport #1')), []);
  });
});

describe('PR 조회 한 번', () => {
  const nodes = (n) => ({ pullRequests: { nodes: n } });
  const ok = { data: { p0: { pullRequest: { state: 'OPEN', commits: { nodes: [{ commit: { statusCheckRollup: { state: 'SUCCESS' } } }] } } }, p1: { pullRequest: null }, m_storeport: nodes([{ number: 5, title: 't', body: 'b', mergedAt: at(1) }]), m_fork: nodes([]) } };
  it('응답 읽기 · 없는 번호는 빠지고 · 머지 목록이 없으면 null', () => {
    assert.match(buildPrQuery(['fork#360']), /p0: repository\(owner:"CuriocityDevAi",name:"agilo-medusa-pos-fork"\)\{pullRequest\(number:360\)/);
    const r = parsePrResponse(ok, ['storeport#1', 'fork#2']);
    assert.deepEqual([...r.prs], [['storeport#1', { state: 'OPEN', ci: 'SUCCESS' }]]); assert.equal(r.merged[0].ref, 'storeport#5');
    assert.equal(parsePrResponse({ data: { p0: null } }, ['storeport#1']), null); assert.equal(parsePrResponse(null, []), null);
  });
  it('실패하면 옛 값과 옛 시각을 지킨다', async () => {
    await refreshPrTruth(['storeport#1', 'fork#2'], { query: async () => ok, nowMs: () => 7 });
    await refreshPrTruth(['storeport#1'], { query: async () => { throw new Error('x'); }, nowMs: () => 99 });
    assert.deepEqual([getPrTruth().atMs, getPrTruth().ok, getPrTruth().merged.length], [7, false, 1]);
  });
});

const OLD_PLAN = {
  updated_at: at(5), basis: { text: '기준 글', kyu_quote: '인용', at: at(9) },
  held: [{ title: '옛 꼴 보유', hub: 'm1', order: 1, waiting_for: 'storeport #576 머지되면', req_ids: [], kyu_quote: '' }, { title: '기다리는 보유', hub: 'm1', order: 2, waiting_for: '빈 허브가 생기면', req_ids: [], kyu_quote: '' }],
  changes: [{ at: at(-10), hub: 'm1', item: 'M1-1213-W', from: '새로', to: '바로 발부', kind: 'dispatch', kyu_quote: '' }, { at: at(-10), hub: 'm1', item: '기다리는 보유', from: 1, to: 2, kind: 'down', kyu_quote: '' }],
  kyu_todo: [{ kind: '실기', title: '손 할 일', what: '', how: '', req_ids: [] }],
};
const read = (p) => readPlan(mkdtempSync(join(tmpdir(), 'plan-')), { gitShow: () => JSON.stringify(p) });

function screen(ageMin, { todoPrUnknown = null, ciLogLeak = false, ...over } = {}) {
  const { plan: hand, hidden } = hideStaleHand(read(OLD_PLAN).plan, ageMin);
  const plan = resolveHeld(hand, facts());
  plan.kyu_todo = computeKyuTodo({ handTodo: plan.kyu_todo, merged: [], nowMs: NOW });
  const m = {
    nowMs: NOW, timeHM: '17:30', version: '1.54', runnerStr: '', sourceLine: '', plan, hubs: buildHubs({ plan, nowMs: NOW }), problems: [], titles: new Map(), promptsByReqId: new Map(),
    archive: { rows: [], cats: [] }, hand: { ageMin, hidden }, todoPrUnknown, ciLogLeak, ...over,
    ciData: { allJson: { ci_runners: [] }, runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } }, cloudData: { realCount: 0 }, lastCiByRepo: [] },
  };
  const d = (sec) => renderDetail(m, { ...initialState(), view: 'detail', sec }, { W: 130 }).lines;
  return { m, main: renderMain(m, { W: 130 }).map(stripAnsi).join('\n'), detail: ['head', 'todo', 'hubs', 'changes', 'ci'].flatMap(d).map(stripAnsi).join('\n') };
}

describe('낡은 손 기록 숨김 (D)', () => {
  it('옛 꼴 plan.json 이 오류 없이 읽히고 항목이 그대로다', () => {
    const r = read(OLD_PLAN);
    assert.deepEqual(r.errors, []); assert.equal(r.plan.held.length, 2); assert.equal(r.plan.invalidCount, 0);
  });
  it('나이는 커밋 시각 · 없으면 updated_at · 미래 시각은 모름', () => {
    assert.equal(handAgeMin({ updated_at: at(-9) }, at(70), NOW), 70); assert.equal(handAgeMin({ updated_at: at(5) }, null, NOW), 5);
    assert.equal(handAgeMin({ updated_at: at(-9) }, null, NOW), null); assert.equal(handAgeMin({}, null, NOW), null);
  });
  it('60분까지는 보이고 "손 기록 · N분 전" · 61분부터 · 나이를 모르면 내용이 사라진다', () => {
    const fresh = screen(60);
    for (const w of ['기준(손 기록 · 60분 전): 기준 글', '보유 2 = 풀림 1 · 글 조건 1  (손 기록 · 60분 전)', '손 할 일', '기다리는 보유', '손 기록 1 · 60분 전']) assert.ok(fresh.main.includes(w), w);
    assert.match(fresh.main, /m1 +풀림\(추정\) — 발부할 차례 +옛 꼴 보유 +storeport #576 머지됨/);
    for (const s of [screen(61), screen(null)]) for (const t of [s.main, s.detail]) {
      for (const w of ['기준 글', '옛 꼴 보유', '손 할 일', '기다리는 보유']) assert.ok(!t.includes(w), `낡았는데 보임: ${w}`);
      assert.ok(t.includes('오케 보유: 낡아서 숨김 — 오케에게 물어볼 것'));
    }
    assert.ok(screen(61).main.includes('◌오케 보유 ?'));
  });
  it('숨겨도 Kyu 의 p 요청과 queue 에서 계산한 발부는 남는다', () => {
    const { plan } = hideStaleHand(read(OLD_PLAN).plan, 300);
    const out = mergeQueueAdds(applyRequests(plan, [{ id: 'pull-R1-1', action: 'pull', req_id: 'R1', title: 't', at: at(1) }]), [{ id: 'M1-1213-W', hub: 'm1', at: at(3), quote: '' }]);
    assert.deepEqual(out.held.map((h) => h.title), ['R1 t']); assert.deepEqual(out.changes.map((c) => c.item), ['R1 t', 'M1-1213-W']);
  });
  it('손으로 적은 시각: 발부는 queue 커밋 시각 · 미래는 지금', () => {
    assert.deepEqual(trustChangeTimes(read(OLD_PLAN).plan, [{ id: 'M1-1213-W', at: at(22) }], NOW).changes.map((c) => c.at), [at(22), at(0)]);
  });
  it('꼴이 틀린 항목만 빠지고 나머지는 남는다 · 파일에 되쓰는 길에서는 빼지 않는다', () => {
    const bad = { ...OLD_PLAN, held: [...OLD_PLAN.held, { title: '허브 틀림', hub: 'm9', order: 1, req_ids: [] }, { title: '조건 틀림', hub: 'm1', order: 1, req_ids: [], waiting_on: [{ pr: '#1' }] }], basis: { text: '' } };
    const r = read(bad);
    assert.deepEqual(r.plan.held.map((h) => h.title), ['옛 꼴 보유', '기다리는 보유']); assert.equal(r.plan.invalidCount, 2); assert.equal(r.plan.basis, null);
    assert.equal(r.errors.length, 3); assert.equal(applyRequests({ ...emptyPlan(), ...bad }, []).held.length, 4);
  });
  it('GitHub 를 못 봤으면 할 일 "없음" 이라 하지 않는다 · CI 기록이 빠지면 오늘 통계를 숨긴다', () => {
    const s = screen(61, { todoPrUnknown: 'GitHub 확인 불가 — r 로 새로', ciLogLeak: true });
    assert.ok(s.main.includes('머지된 PR 의 확인 항목: GitHub 확인 불가')); assert.ok(!s.main.includes('막고 있는 일 없음'));
    assert.ok(s.detail.includes('오늘 통계: CI 기록이 빠져서 숨김'));
  });
});

describe('CI 거짓 경보', () => {
  const busy = { ci: { data: { heavy: { queued: 2, oldest_queued_min: 59 }, light: {} } } };
  const iso = (min) => new Date(Date.now() - min * 60_000).toISOString();
  const types = (last, o) => computeCiSummaryAlerts(busy, last, '2026-01-01', o).map((a) => a.msg);
  it('러너가 도는 중이면 멈춤이 아니라 줄 밀림', () => {
    assert.deepEqual(types([{ completed_at: iso(45) }], { running: true }), ['CI 줄 밀림 — 러너는 도는 중 (가장 오래 기다린 것 59분)']);
    assert.deepEqual(types([{ completed_at: iso(45) }]), ['CI 멈춤 의심 (마지막 완료 45분 전)', 'CI 멈춤 의심 (대기 59분)']);
  });
  it('마지막 완료는 조회한 시각까지만 센다', () => assert.deepEqual(types([{ completed_at: iso(45), as_of_ms: Date.now() - 40 * 60_000 }]), ['CI 멈춤 의심 (대기 59분)']));
  it('오늘 기록 파일이 GitHub 보다 30분 넘게 뒤처지면 빠진 것', () => {
    const d = '2026-12-13';
    assert.equal(ciLogLeaking([at(400)], [at(10)], d), true); assert.equal(ciLogLeaking([], [at(10)], d), true);
    assert.equal(ciLogLeaking([at(20)], [at(10)], d), false); assert.equal(ciLogLeaking([], [null], d), false);
    assert.equal(ciLogLeaking([], [at(2000)], d), false, '어제 완료는 오늘 기록과 비교하지 않는다');
  });
});

// ── M2-1213-AE: relay #274 리뷰(R0-1213-AN) blocker 재현 ─────────────────────
describe('blocker 1 — 조회가 실패하면 0 이 아니라 모름', () => {
  const unk = 'GitHub 확인 불가(네트워크 끊김)';
  it('GitHub 실패 + 낡은 손 기록: 머리와 제목 모두 ? · 0 이라고 하지 않는다', () => {
    const { main, detail } = screen(61, { todoPrUnknown: unk });
    assert.match(main.split('\n').slice(0, 3).join('\n'), /◆Kyu 할 일 \?/);
    for (const t of [main, detail]) { assert.doesNotMatch(t, /Kyu 할 일 \(?0\)?/); assert.doesNotMatch(t, /계산 0/); assert.ok(t.includes(unk)); }
  });
  it('GitHub 실패 + 신선한 손 기록: 아는 수 + ? · 손 기록만 낡아도 ?', () => {
    assert.match(screen(5, { todoPrUnknown: unk }).main, /◆Kyu 할 일 (\d+\+)?\?/);
    assert.match(screen(61).main, /◆Kyu 할 일 (\d+\+)?\?/);
    assert.doesNotMatch(screen(5).main, /◆Kyu 할 일 [^ ]*\?/, '다 알면 ? 가 없다');
  });
});

describe('blocker 2 — 안 풀린 조건을 "풀림" 이라 하지 않는다', () => {
  const LINES = {
    'M3-1213-S': 'M3-1213-S(리뷰) · relay #271 · CHANGES · blocker 1 · nit 2', 'R0-1213-AM': 'R0-1213-AM · relay #273 · APPROVE · blocker 0 · nit 3',
    'M1-1213-Y': 'M1-1213-Y · 착지 · PR #279 · head 7940d2e', 'M1-1213-B': 'M1-1213-B · relay #274 · blocker 못 닫음 · head 0', 'M0-1212-I': 'M0-1212-I · 착지 · PR #1 · head 2',
  };
  const f = (o = {}) => facts({ taskState: () => 'done', reportLine: (id) => LINES[id] ?? null, prs: new Map([['storeport#552', { state: 'MERGED', ci: 'SUCCESS' }], ['relay#1', { state: 'CLOSED', ci: null }]]), ...o });
  const st = (h, o) => evalHeld({ title: 'x', ...h }, f(o)).state;
  const task = (id, o) => st({ waiting_on: [{ task: id }] }, o);
  it('리뷰 결과가 CHANGES 인 일감 · "리뷰가 통과하면"', () => {
    assert.notEqual(task('M3-1213-S'), 'met'); assert.notEqual(st({ waiting_for: 'M3-1213-S 리뷰가 통과하면' }), 'met');
    assert.match(evalHeld({ waiting_on: [{ task: 'M3-1213-S' }] }, f()).label, /CHANGES/);
  });
  it('배포가 조건이면 머지만으로 풀지 않고 사람 조건', () => {
    assert.equal(st({ waiting_for: 'storeport #552 가 개발 서버에 배포되면' }), 'human');
    assert.equal(st({ waiting_for: '개발 서버에 배포되면', waiting_on: [{ pr: 'storeport#552' }] }), 'human');
  });
  it('"일감 3개(M0-1212-I →)" 처럼 일부만 아는 글', () => assert.notEqual(st({ waiting_for: '환불 회수 일감 3개(M0-1212-I →)가 끝나면' }), 'met'));
  it('APPROVE · 착지만 풀림 · 못 닫음은 아직 · 리포트를 못 읽거나 판정이 없으면 확인 불가', () => {
    assert.deepEqual(['R0-1213-AM', 'M1-1213-Y', 'M1-1213-B', 'M9-1213-Z'].map((id) => task(id)), ['met', 'met', 'pending', 'unknown']);
    assert.equal(task('M1-1213-B', { mergedIds: new Set(['M1-1213-B']) }), 'met', '머지된 PR 이 있으면 풀림');
    assert.equal(st({ waiting_on: [{ pr: 'relay#1' }] }), 'pending', '닫히기만 한 PR');
  });
});

describe('조회 실패가 다른 자리로 새지 않는다', () => {
  it('실패 이유를 짧은 말로 · 원문은 싣지 않는다', async () => {
    assert.deepEqual(['error connecting to api.github.com', 'API rate limit exceeded', '{"errors":[{"type":"RATE_LIMITED"}]}', 'timeout', 'ENOENT ', 'HTTP 401: Bad credentials', '?'].map(ghErrorReason),
      ['네트워크 끊김', '조회 한도 초과', '조회 한도 초과', '응답 없음', 'gh 명령 없음', '로그인 필요', '조회 실패']);
    await refreshPrTruth([], { query: async () => ({ errors: [{ type: 'RATE_LIMITED' }] }) });
    assert.deepEqual([getPrTruth().ok, getPrTruth().error], [false, '조회 한도 초과']);
  });
  it('CI 큐 · 문제 · 진행도 0 대신 모름', () => {
    const { main, detail } = screen(5, { ghUnknown: '네트워크 끊김', ciUnknown: '네트워크 끊김', runUnknown: '러너 확인 불가' });
    for (const w of ['●진행 ?', '■문제 ?', 'CI 큐 (모름)', '대기열을 모름(네트워크 끊김)']) assert.ok(main.includes(w), w);
    assert.doesNotMatch(main + detail, /SH 0/);
  });
  it('일감 상태 · 머지 기록도 조회가 실패했으면 "없음" 이라 하지 않는다', () => {
    const o = { mergedKnown: false, tasksKnown: false };
    for (const w of ['M9-1213-Z 가 끝나면', 'M9-1213-Z 가 머지되면', 'M3-1213-S 가 끝나면']) assert.equal(text(w, o).state, 'unknown', w);
    assert.equal(text('M0-1213-R 이 머지되면', o).state, 'met');
  });
  it('리포트 첫 줄 판정 — 실제 줄들', () => {
    const cases = { changes: ['M1-1213-K(리뷰) · fork #355 CHANGES · storeport #568 APPROVE(머지는 보류)', '# M3-1213-A — 완료 · CHANGES · blocker 1'], approve: ['M1-1213-H(리뷰) · fork #354 · **APPROVE** · blocker 0'],
      landed: ['M2-1213-AD · 착지 · PR #280', 'M1-1213-X · relay #271 · blocker 닫음 · 새 head a1'], open: ['M2 · relay #274 · blocker 못 닫음', '부분 완료 — PR #267', 'M1 · 착지 못 함', 'APPROVE 대기'], null: ['M2-1213-Y · 완료 · storeport PR #578', '', null] };
    for (const [want, ls] of Object.entries(cases)) for (const l of ls) assert.equal(String(reportVerdict(l)), want, String(l));
  });
  it('단순한 글만 풀고, 다른 말이 섞이면 글 조건이 남는다', () => {
    assert.equal(text('storeport #576 가 머지되면(같은 파일)').state, 'met');
    for (const w of ['storeport #576 머지되고 하루 지나면', 'storeport #576 과 다음 일감이 끝나면', 'storeport #576 머지(CI 초록이면)', '손님 화면이 storeport #576 뒤 조용하면']) assert.equal(text(w).state, 'text', w);
  });
});

describe('Kyu 할 일 — 지금 / 조건 대기', () => {
  const t = (title, status, kind = '실기') => ({ kind, title, status, what: '', how: '', req_ids: [] });
  it('적힌 글로 지금인지 알 수 있을 때만 지금 · 모르면 대기', () => { // NOW = 17:30 WIB
    assert.equal(handWait(t('a', '지금 가능'), NOW), null); assert.equal(handWait(t('a', '17:20 WIB 이후 가능'), NOW), null); assert.equal(handWait(t('a', '오케가 물음', '결정'), NOW), null);
    assert.equal(handWait(t('a', '17:53 WIB 이후 가능'), NOW), '17:53 WIB 이후 가능'); assert.equal(handWait(t('[대기 · 설계심이 켜진 뒤] a', '지금 가능'), NOW), '설계심이 켜진 뒤');
    assert.equal(handWait(t('a', '개발 서버 배포 뒤'), NOW), '개발 서버 배포 뒤'); assert.match(handWait(t('a'), NOW), /안 적힘/);
  });
  it('머지된 PR 의 실기는 배포를 모르므로 대기 · 오케가 부탁했거나 "지금 가능" 이면 지금', () => {
    const merged = [pr('storeport#1', BODY), pr('storeport#2', BODY)];
    const run = (events, handTodo = []) => computeKyuTodo({ events: parseKyuEvents(jsonl(...events)).events, merged, handTodo, nowMs: NOW, facts: facts() }).map((x) => [x.prs?.[0] || x.title, x.wait]);
    assert.deepEqual(run([]), [['storeport#1', DEPLOY_WAIT], ['storeport#2', DEPLOY_WAIT]]);
    assert.deepEqual(run([ev('check_request', 'C1', { prs: ['storeport#2'] })]), [['storeport#2', null], ['storeport#1', DEPLOY_WAIT]]);
    assert.deepEqual(run([], [t('손 storeport #1', '지금 가능')]), [['손 storeport #1', null], ['storeport#2', DEPLOY_WAIT]]);
    assert.deepEqual(run([ev('ask', 'Q1', { waiting_for: '빈 허브가 생기면' }), ev('ask', 'Q2', { waiting_for: 'storeport #576 머지되면' })]).slice(0, 2), [['Q2 제목', null], ['Q1 제목', '빈 허브가 생기면']]);
  });
  it('맨 위 숫자는 지금 할 수 있는 것만 · 대기는 무엇을 기다리는지와 함께', () => {
    const { m } = screen(5);
    m.plan.kyu_todo = [{ ...t('지금 일', '지금 가능'), wait: null }, { ...t('[대기 · 배포 뒤] 나중 일'), wait: '배포 뒤' }];
    const ls = renderMain(m, { W: 130 }).map(stripAnsi).join('\n');
    assert.match(ls, /◆Kyu 할 일 1 /); assert.match(ls, /Kyu 할 일 \(1\) · 조건 대기 1/); assert.match(ls, /◇실기 +나중 일 +⟵ 배포 뒤/);
  });
});

describe('내보내기 (--export)', () => {
  it('화면과 같은 숫자 · 구역 · 출처와 나이 · 모름의 이유', () => {
    const { m, main } = screen(5, { todoPrUnknown: 'GitHub 확인 불가(네트워크 끊김)' });
    const d = buildExport(m);
    assert.deepEqual(Object.keys(d), ['schema', 'head', 'generated_at', 'tower_version', 'content_hash', 'unknown', 'shortened', 'search_fields', 'categories', 'detail', 'problems', 'kyu_todo', 'hubs', 'held', 'held_waits', 'prs', 'changes', 'ci', 'archive', 'sources', 'shortened_fields', 'rows']);
    assert.ok(main.includes(`◆Kyu 할 일 ${d.head.kyu_now.text} `)); assert.equal(d.head.kyu_now.unknown.length, 1); assert.deepEqual(d.unknown, ['GitHub 확인 불가(네트워크 끊김)']);
    assert.deepEqual([d.held.released.map((h) => h.title), d.held.waiting.map((h) => h.state)], [['옛 꼴 보유'], ['text']]); assert.equal(d.sources.held.age_min, 5);
  });
  it('낡은 손 기록의 내용은 파일에도 없다', () => {
    const s = JSON.stringify(buildExport(screen(61).m));
    for (const w of ['기준 글', '옛 꼴 보유', '손 할 일', '기다리는 보유']) assert.ok(!s.includes(w), w);
    assert.equal(buildExport(screen(61).m).head.held.text, '?');
  });
  it('연락처 · 토큰은 가린다 · 날짜와 PR 번호는 그대로', () => {
    for (const x of ['+62 812-3456-7890', '081234567890', 'a.b@mail.com', `ghp_${'a'.repeat(36)}`, `123456789:${'A'.repeat(35)}`]) assert.equal(scrub(`x ${x}`), 'x [가림]', x);
    const keep = '2026-12-13T18:00 storeport #579 · a020d33de805631acde982834d5d8a5142cf8415'; assert.equal(scrub(keep), keep);
  });
  it('넘치면 글만 줄이고 항목 수는 지킨다 · 100KB 안쪽 · 반쯤 쓴 파일을 남기지 않는다', () => {
    const { m } = screen(5);
    m.problems = Array.from({ length: 100 }, (_, i) => ({ msg: `${i} ${'긴글'.repeat(300)}`, level: 'red' }));
    const d = buildExport(m); assert.equal(d.problems.length, 100); assert.equal(d.shortened, true); assert.deepEqual([d.problems[0].truncated, d.problems[0].full_length.msg], [true, 602]);
    const dir = mkdtempSync(join(tmpdir(), 'exp-')); const bytes = writeExport(join(dir, 't.json'), d);
    assert.ok(bytes <= EXPORT_MAX_BYTES + 1); assert.deepEqual(readdirSync(dir), ['t.json']); assert.equal(JSON.parse(readFileSync(join(dir, 't.json'), 'utf8')).schema, 'tower-export/2');
  });
});
