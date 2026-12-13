// scripts/__tests__/tower-export-v2.test.mjs  M2-1213-AH — 내보낸 파일 = tower 화면 전부 (Kyu 12-13 18:11 "가감하지 않고 그대로")
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildHubs, renderMain, SECTIONS } from '../watch/tower-v4.mjs';
import { emptyPlan } from '../watch/plan.mjs';
import { stripAnsi } from '../watch/text-width.mjs';
import { EXPORT_MAX_BYTES, SECTION_KEYS as KEY, buildDetail, buildExport, contentHash, prStage, searchText } from '../watch/tower-export.mjs';
import { CATEGORY, categorize, parseQueueText, toneOf } from '../watch/export-category.mjs';
import { ciToday, cloudQuery, countCloudToday, fetchExportFacts, parseFacts, reasonOf, typicalMinutes, verdictOf } from '../watch/export-facts.mjs';

const NOW = Date.parse('2026-12-13T19:30:00+07:00');
const iso = (min) => new Date(NOW - min * 60_000).toISOString();
const LONG = '기준 글 '.repeat(200).trim();

export function model(over = {}) {
  const changes = Array.from({ length: 5 }, (_, i) => ({ at: iso(i + 1), hub: 'm2', item: `M2-1213-${'ABCDE'[i]}`, from: '새로', to: '바로 발부', kind: 'dispatch', kyu_quote: `원문 ${i}`, auto: true }));
  const plan = { ...emptyPlan(), updated_at: iso(5), basis: { text: LONG, at: iso(60), kyu_quote: '기준 원문' }, changes,
    held: [{ title: '보유 하나', hub: 'm1', req_ids: ['R001'], kyu_quote: '보유 원문', waiting_for: '', cond: { state: 'none', label: '' } }],
    kyu_todo: [{ kind: '실기', title: '할 일 하나', what: '', how: '', req_ids: ['R002'], kyu_quote: '할 일 원문', src: '손 기록', wait: null }] };
  const issued = { m2: [{ id: 'M2-1213-Q', title: '기다리는 일', ageSec: 30, expectedMin: 30 }] };
  const q = (repo, n, light) => ({ repo: `CuriocityDevAi/${repo}`, pr: `#${n}`, prNum: n, check: 'ci', queued_min: 22, light, created_at: iso(22) });
  return {
    nowMs: NOW, timeHM: '19:30', version: '1.54', runnerStr: 'runner v8 1분 전', sourceLine: '자료: GitHub 1분 전', sourceWarn: false, versionNote: '⚠ 최신 내용 다름', deviceLines: [{ text: 'R0 = iMac 1분 전', stale: false }],
    mem: { text: 'Air 메모리 20GB', level: 'ok' }, plan, issued, hubs: buildHubs({ plan, issued, waitStats: { m2: { avgMin: 3 } }, nowMs: NOW }),
    problems: [{ msg: '문제 하나', level: 'red' }], titles: new Map(), promptsByReqId: new Map(), hand: { ageMin: 5, hidden: false }, planAt: iso(5),
    archive: { rows: [{ id: 'R045', req: { text_versions: [{ at: iso(99), text: '보관 원문' }] }, title: '보관 하나', cat: 'POS', priority: 'P1', redot: 0, days: 3, verdict: '살아 있음', size: 'S', star: 1, waiting: '', closing: false }], cats: [{ name: 'POS', count: 1 }] },
    ciData: { allJson: { ci_runners: [{ name: 'ci-box-storeport-heavy-imac', status: 'online' }, { name: 'ci-box-storeport-heavy-mystery', status: 'online' }] }, cloudData: { realCount: 0 }, lastCiByRepo: [], poolWaitStats: { 'storeport-heavy': { avgWait: 4 } },
      runState: { heavy: { inProgress: [{ repo: 'CuriocityDevAi/storeport', pr: '#579', job: 'heavy-mac-pos', running_min: 10, runner: 'ci-box-storeport-heavy-imac' }], queued: [q('storeport', 579), q('storeport', 580)] }, light: { inProgress: [], queued: [q('agilo-medusa-pos-fork', 360, true)] } } },
    ...over,
  };
}
describe('화면 ↔ 파일 구역 대조', () => {
  it('화면의 모든 구역이 파일에 있다', () => {
    const d = buildExport(model());
    for (const s of SECTIONS) { assert.ok(KEY[s], `새 구역 ${s} 를 파일에도 실어야 함`); assert.ok(d[KEY[s]], `파일에 ${s} 구역이 없음`); }
  });
  it('구역마다 건수가 화면 글과 같다', () => {
    const m = model();
    const main = renderMain(m, { W: 160 }).map(stripAnsi).join('\n');
    const d = buildExport(m);
    const num = (re) => main.match(re)?.slice(1).map(Number);
    assert.deepEqual(num(/SH (\d+) · SL (\d+) · FH (\d+) · FL (\d+)/), [2, 0, 0, 1]);
    assert.deepEqual(d.ci.pools.map((p) => p.queued.length), [2, 0, 0, 1]);
    assert.deepEqual([d.changes.count], num(/바뀐 순서 \((\d+)\)/));
    assert.deepEqual([d.archive.count], num(/꺼낸 요구 (\d+)건/));
    assert.deepEqual([d.problems.length], num(/문제 \((\d+)\)/));
    assert.equal(d.archive.next, 'R045'); assert.deepEqual(d.ci.unknown_runners, main.match(/미분류 러너: (\S+)/).slice(1));
    assert.deepEqual([d.ci.pools[0].imac.state, d.ci.pools[0].imac.job.pr, d.ci.pools[0].imac.job.running_min, d.ci.pools[0].avg_wait_min], ['running', '#579', 10, 4]);
  });
  it('머리의 메모리 · 출처 · 버전 경고 · 기기와 자르지 않은 기준 글 · Kyu 원문', () => {
    const d = buildExport(model());
    assert.deepEqual([d.head.memory.text, d.head.source_line.text, d.head.version_note, d.head.devices[0].text], ['Air 메모리 20GB', '자료: GitHub 1분 전', '⚠ 최신 내용 다름', 'R0 = iMac 1분 전']);
    assert.equal(d.head.basis.text, LONG); assert.equal(d.head.basis.kyu_quote, '기준 원문');
    assert.deepEqual([d.held.waiting[0].req_ids, d.held.waiting[0].kyu_quote, d.kyu_todo.now[0].req_ids, d.kyu_todo.now[0].kyu_quote], [['R001'], '보유 원문', ['R002'], '할 일 원문']);
  });
  it('CI 조회가 실패했으면 0 이 아니라 모름', () => {
    const d = buildExport(model({ ciUnknown: '네트워크 끊김' }));
    assert.equal(d.ci.unknown, '네트워크 끊김'); assert.equal(d.ci.pools, null);
  });
});

const QUEUE = `M2-1213-Q
모델: opus
예상: 45분
분류: 고객 화면
원장 대사: Kyu 12-13 "찾기 기능이야"

## 고정 머리
- 리포 = **relay 만**
- 상한 50분.

# 쉬운 제목

## 목적(쉬운 말)
폰에서 본다.
둘째 줄.

## [REQ]
1. x`;
const PR = { ref: 'relay#274', repo: 'relay', number: 274, title: 'feat(tower): x (M2-1213-AA)', branch: 'M2-1213-AA', draft: false, createdAt: iso(120), updatedAt: iso(1), mergedAt: null, paths: ['scripts/tower.mjs'], ci: 'SUCCESS', headAt: iso(90), commentsCut: false, reviews: [] };
const facts = (over = {}) => ({ prs: { open: [PR], openTotal: 1, merged: [], cloudLimit: 8 }, prsError: null, runs: [], runsError: null, cloudUsed: 6, atMs: NOW, ...over });

describe('분류 (C1)', () => {
  it('규칙 표: 분류 줄 → 리포와 경로 → 글의 낱말(추정) → 모름', () => {
    const pr = (repo, ...paths) => ({ prs: [{ repo, paths }], texts: ['설계심 글'] });
    const rows = [
      [{ declared: '고객 화면', prs: [{ repo: 'fork' }] }, '고객 화면', false], [{ declared: 'POS' }, 'Anchor', false], [{ declared: '설계심 (2차)' }, '설계심', false],
      [pr('fork'), 'Anchor', false], [pr('storeport', 'apps/commerce-core/a.ts', 'apps/customer-display/src/b.tsx'), '고객 화면', false], [pr('storeport', 'apps/commerce-core/a.ts'), '서버', false],
      [pr('relay', 'sim/core/a.mjs'), '설계심', false], [pr('relay', 'plans/sim-flow2-20261213.md'), '설계심', false], [pr('relay', 'scripts/tower.mjs'), '도구', false],
      [{ prs: [{ repo: 'storeport' }], texts: ['손님 화면 글자 크기'] }, '고객 화면', true], [{ texts: ['POS 칩 줄'] }, 'Anchor', true], [{ texts: ['쿠폰 되돌리기'] }, '서버', true], [{ texts: ['모를 글'] }, 'unknown', false], [{ declared: '없는 이름', texts: [] }, 'unknown', false],
    ];
    for (const [a, category, category_guess] of rows) assert.deepEqual(categorize(a), { category, category_guess }, JSON.stringify(a));
    assert.deepEqual(Object.values(CATEGORY), ['설계심', 'Anchor', '고객 화면', '서버', '도구']);
  });
  it('큐 파일 머리: 분류 · 쉬운 제목 · 목적 · 원문 · 예상 · 상한', () => {
    assert.deepEqual(parseQueueText(QUEUE), { declared: '고객 화면', origin: null, simCase: null, title: '쉬운 제목', purpose: '폰에서 본다.\n둘째 줄.', quote: 'Kyu 12-13 "찾기 기능이야"', expectedMin: 45, limitMin: 50, repoLine: '- 리포 = **relay 만**' });
    assert.equal(parseQueueText(null), null); assert.deepEqual([parseQueueText('M2\n글').title, parseQueueText('M2\n글').limitMin], [null, null]);
  });
});

describe('허브 줄 tone (C3)', () => {
  it('경계값: 예상과 같으면 ok · 넘으면 late · 상한의 85% 부터 over · 잴 수 없으면 unknown', () => {
    const t = [[45, 45, 60, 'ok'], [46, 45, 60, 'late'], [50, 45, 60, 'late'], [51, 45, 60, 'over'], [51, 60, 60, 'over'], [99, 45, null, 'late'], [10, null, 60, 'ok'], [10, null, null, 'unknown'], [null, 45, 60, 'unknown']];
    for (const [e, x, l, want] of t) assert.equal(toneOf(e, x, l), want, `${e}/${x}/${l}`);
  });
  it('일하는 허브와 쉬는 허브 · 다음 일감 · 방금 끝낸 일', () => {
    const running = { m2: { id: 'M2-1213-Q', title: '화면 제목', elapsedMin: 46, expectedMin: 45, model: 'opus', state: '작업 중', startMs: NOW - 46 * 60_000 } };
    const m = model(); m.hubs = buildHubs({ plan: m.plan, issued: { m2: [{ id: 'M2-1213-R', title: '다음 일', ageSec: 30 }] }, running, nowMs: NOW });
    const x = { queue: new Map([['M2-1213-Q', parseQueueText(QUEUE)]]), claims: [{ id: 'M1-1213-A', state: 'done', at: iso(90) }, { id: 'M1-1213-B', state: 'done', at: iso(12) }] };
    const hubs = Object.fromEntries(buildExport(m, x).hubs.map((h) => [h.hub, h]));
    const r = hubs.m2.running; assert.deepEqual([hubs.m2.state, r.title, r.tone, r.limit_min, r.category, r.started_at], ['일하는 중', '쉬운 제목', 'over', 50, '고객 화면', iso(46)]);
    assert.deepEqual([hubs.m2.queue_count, hubs.m2.issued[0].title], [1, '다음 일']); assert.match(searchText(r), /M2-1213-Q.*쉬운 제목.*찾기 기능이야/);
    assert.deepEqual([hubs.m1.state, hubs.m1.last_done.id, hubs.m1.last_done.ago_min], ['쉬는 중', 'M1-1213-B', 12]);
    assert.equal(buildExport(model({ runUnknown: '러너 확인 불가' })).hubs[0].state, 'unknown');
  });
});

describe('머지까지 온 길 (C4)', () => {
  it('리뷰 첫 줄 판정 — 실제 줄들', () => {
    const cases = { CHANGES: ['**R0-1213-AN · relay #274 · CHANGES · blocker 2 · nit 5** (head `a`)', '**판정: CHANGES · blocker 1 · nit 4** (M3-1213-M)', '**CHANGES · blocker 1 · nit 3** (M1-1213-Z)'], APPROVE: ['**R0-1213-AS 리뷰 · APPROVE · blocker 0 · nit 1**'],
      null: ['**M2-1213-AE — R0-1213-AN 의 blocker 2개 닫음 · 재리뷰 요청**', '**blocker 고침 · 재확인은 다른 허브가** (스스로 APPROVE 하지 않음)', '### 헌장 검사 결과 · REPORT', ''] };
    for (const [want, ls] of Object.entries(cases)) for (const l of ls) assert.equal(String(verdictOf(l)), want, l);
    assert.equal(reasonOf('**CHANGES**\n\n### Blocker 1 — 머리에 `0`\n글\n### Blocker 2 — 풀림으로 보임'), '머리에 0 / 풀림으로 보임'); assert.equal(reasonOf('**CHANGES**\n첫 문장'), '첫 문장');
  });
  it('단계', () => {
    const rv = (verdict, min) => ({ verdict, at: iso(min), who: 'R0-1213-A', reason: null });
    const at = (o, live = []) => { const s = prStage({ ...PR, ...o }, live); return [s.stage, s.status, s.who?.hub]; };
    assert.deepEqual(at({}), ['리뷰', '리뷰 기다림', undefined]); assert.deepEqual(at({ draft: true }), ['올림', '초안', undefined]);
    assert.deepEqual(at({}, [{ id: 'R0-1213-Z', title: 'relay #274 리뷰' }]), ['리뷰', '리뷰 중', 'r0']); assert.deepEqual(at({}, [{ id: 'R0-1213-Z', title: 'storeport #274 리뷰' }]), ['리뷰', '리뷰 기다림', undefined]);
    assert.deepEqual(at({ reviews: [rv('CHANGES', 10)] }), ['리뷰', '고칠 차례', undefined]); assert.deepEqual(at({ reviews: [rv('CHANGES', 100)] }), ['리뷰', '고침 · 재리뷰 기다림', undefined]);
    assert.deepEqual(at({ reviews: [rv('CHANGES', 10)] }, [{ id: 'M2-1213-Z', title: 'relay #274 blocker 닫기' }]), ['리뷰', '고치는 중', 'm2']);
    for (const [ci, want] of [['PENDING', ['CI', 'CI 도는 중']], ['FAILURE', ['CI', 'CI 실패']], ['SUCCESS', ['머지', '머지 기다림']], [null, ['CI', 'CI 기록 없음']]]) assert.deepEqual(at({ ci, reviews: [rv('CHANGES', 20), rv('APPROVE', 10)] }).slice(0, 2), want);
  });
  it('조회 못 하면 PR 은 빈 목록이 아니라 모름', () => {
    assert.deepEqual([buildExport(model()).prs.open, buildExport(model()).prs.unknown], [null, 'GitHub 조회 안 함']);
    const d = buildExport(model(), { facts: facts({ prs: null, prsError: '조회 한도 초과' }) }); assert.deepEqual([d.prs.open, d.prs.unknown, d.unknown], [null, '조회 한도 초과', ['열린 PR: 조회 한도 초과']]);
  });
});

describe('CI 요약 (C5)', () => {
  it('오늘 통과/전체 · 보통 걸리는 분 · 3번 미만은 모름', () => {
    const run = (conclusion, min, status = 'completed') => ({ status, conclusion, updated_at: iso(min) });
    assert.deepEqual(ciToday([run('success', 9), run('failure', 5), run('cancelled', 1), run('skipped', 1), run(null, 0, 'in_progress')]), { passed: 1, total: 2, last_done_at: iso(5) });
    const rec = (job, run_min, conclusion = 'success') => ({ repo: 'CuriocityDevAi/storeport', job, run_min, conclusion });
    assert.deepEqual([...typicalMinutes([rec('a', 9), rec('a', 1), rec('a', 3), rec('a', 99, 'failure'), rec('b', 1)])], [['CuriocityDevAi/storeport|a', 3]]);
    const d = buildExport(model(), { facts: facts(), typical: new Map([['CuriocityDevAi/storeport|heavy-mac-pos', 16]]), cloudExtra: 2 });
    assert.deepEqual([d.ci.running.length, d.ci.running[0].typical_min, d.ci.summary.cloud_used_today, d.ci.summary.cloud_limit], [1, 16, 6, 10]);
    assert.equal(buildExport(model()).ci.summary.passed_today, null); assert.equal(buildExport(model()).ci.running[0].typical_min, null);
  });
  it('클라우드: 러너를 받은 것만 · 취소돼도 받았으면 셈 · 커밋 하나라도 답이 없으면 모름', () => {
    const c = (...runs) => ({ checkSuites: { nodes: [{ checkRuns: { nodes: runs.map(([conclusion, steps, min = 5]) => ({ conclusion, startedAt: iso(min), steps: { totalCount: steps } })) } }] } });
    const since = NOW - 60 * 60_000;
    assert.equal(countCloudToday({ data: { storeport: { c0: c(['SUCCESS', 8], ['SKIPPED', 0]), c1: c(['CANCELLED', 8], ['CANCELLED', 0], ['SUCCESS', 8, 90]) } } }, 'storeport', since), 2);
    assert.equal(countCloudToday({ data: { storeport: { c0: null } } }, 'storeport', since), null); assert.match(cloudQuery('fork', ['abc']), /c0:object\(oid:"abc"\)/);
  });
  it('GitHub 가 실패해도 죽지 않고 이유를 남긴다', async () => {
    const f = await fetchExportFacts({ sinceMs: NOW, call: async () => { throw new Error('API rate limit exceeded'); } });
    assert.deepEqual([f.prs, f.prsError, f.runs, f.runsError, f.cloudUsed], [null, '조회 한도 초과', null, '조회 한도 초과', null]); assert.equal(parseFacts({ data: {} }), null);
  });
});

describe('크기 · 상세 · 바뀜 판단', () => {
  const big = () => { const m = model(); m.plan.held = Array.from({ length: 60 }, (_, i) => ({ title: `보유 ${i}`, hub: 'm1', req_ids: [], kyu_quote: '원문 '.repeat(400), cond: { state: 'none', label: '' } })); m.hubs = buildHubs({ plan: m.plan, nowMs: NOW }); return m; };
  it('첫 파일은 상한 안쪽 · 잘랐으면 표시와 원래 길이 · 온전한 글은 둘째 파일 · 기준 글은 안 자름', () => {
    const m = big(); const d = buildExport(m); const t = buildDetail(m);
    assert.ok(Buffer.byteLength(JSON.stringify(d)) <= EXPORT_MAX_BYTES); assert.equal(d.held.waiting.length, 60);
    const h = d.held.waiting[0]; assert.deepEqual([d.shortened, h.truncated, h.full_length.kyu_quote, d.head.basis.text], [true, true, 1199, LONG]);
    assert.equal(t.full.held.waiting[0].kyu_quote.length, 1199); assert.equal(buildExport(model()).shortened, false);
  });
  it('둘째 파일: 바뀐 순서 전/후 · 보관함 원문 · 일감의 목적과 지나온 길과 바로 가기', () => {
    const x = { facts: facts(), queue: new Map([['M2-1213-Q', parseQueueText(QUEUE)]]), events: new Map([['M2-1213-Q', [{ event: 'queued', ts: iso(50) }, { event: 'artifact', repo: 'CuriocityDevAi/curiocity-relay', pr_number: 274 }]]]), reports: new Set() };
    const d = buildExport(model(), x); const t = buildDetail(model(), x);
    assert.equal(d.detail.tasks, Object.keys(t.tasks).length); assert.equal(d.detail.changes, t.changes.count); assert.equal(t.changes.groups.reduce((s, g) => s + g.rows.length, 0), d.changes.count); assert.equal(t.archive.R045.kyu_quotes[0].text, '보관 원문');
    const q = t.tasks['M2-1213-Q']; assert.equal(q.purpose, '폰에서 본다.\n둘째 줄.'); assert.deepEqual(q.path.map((p) => [p.step, p.at, p.state]), [['발부', iso(50), '지남'], ['시작', null, 'unknown'], ['PR', iso(120), '지남'], ['리뷰', null, '아직'], ['CI', null, '시각 모름'], ['머지', null, '아직']]);
    assert.deepEqual([q.links.prs, q.links.report], [['https://github.com/CuriocityDevAi/curiocity-relay/pull/274'], null]);
  });
  it('시각 · 나이 · 경과만 바뀌면 해시가 같고, 내용이 바뀌면 다르다', () => {
    const hash = (min, over) => buildExport({ ...model(over), nowMs: NOW + min * 60_000, runnerStr: `runner ${min}분 전` }).content_hash;
    assert.equal(hash(0), hash(4)); assert.notEqual(hash(0), hash(0, { problems: [] })); assert.equal(contentHash({ a: '3분 전' }), contentHash({ a: '14분 전' }));
  });
  it('연락처와 토큰은 두 파일 모두에서 가린다', () => {
    const m = model(); m.problems = [{ msg: `x a.b@mail.com 081234567890 ghp_${'a'.repeat(36)}`, level: 'red' }]; m.plan.changes[0].kyu_quote = '+62 812-3456-7890';
    for (const s of [buildExport(m), buildDetail(m)].map((o) => JSON.stringify(o))) assert.doesNotMatch(s, /mail\.com|08123|812-3456|ghp_/);
  });
});
