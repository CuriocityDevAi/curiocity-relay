// scripts/__tests__/tower-export-v2.test.mjs  M2-1213-AH — 내보낸 파일 = tower 화면 전부 (Kyu 12-13 18:11 "가감하지 않고 그대로")
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildHubs, renderMain, SECTIONS } from '../watch/tower-v4.mjs';
import { emptyPlan } from '../watch/plan.mjs';
import { stripAnsi } from '../watch/text-width.mjs';
import { buildExport } from '../watch/tower-export.mjs';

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
/** 화면 구역 → 파일 키. 화면에 구역이 늘면 여기와 파일에도 넣어야 시험이 통과한다. */
const KEY = { head: 'head', problems: 'problems', todo: 'kyu_todo', hubs: 'hubs', changes: 'changes', ci: 'ci', archive: 'archive' };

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
