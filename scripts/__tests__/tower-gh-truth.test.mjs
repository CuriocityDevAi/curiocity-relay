// scripts/__tests__/tower-gh-truth.test.mjs
// M1-1211-I 검증: tower 상태 판정 1차 출처 = GitHub
//   - Air 러너: 가짜 runner-status all.json · fetch 실패 시 "확인 불가(시각)" · 응답 없음 단정 금지
//   - iMac CI: 가짜 main ci-box heartbeat(imac.json) · MBP 러너 꺼짐 = 정상
//   - ■주의: 가짜 claims · blocked 표시 · 48h 넘은 옛 claim / stale-auto 숨김
//   - 머리 "데이터 출처: GitHub · 기준 시각" 줄 · renderLayout 실제 출력
//   - 러너 모델 파싱 opus / sonnet / 없음 → resolveItemModel
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  pickGhAllJson, judgeAirRunner, judgeImacCi, applyMachineTruth,
  claimOriginMs, computeBlockedClaimAlerts, renderSourceLine, fmtWib,
  refreshGhTruth, _setGhTruthForTest,
} from '../watch/gh-truth.mjs';
import { renderLayout, buildMachineState } from '../watch/ci-watch-render.mjs';
import { computeRunnerAlerts } from '../watch/runner-alerts.mjs';
import { parseModelLine } from '../lib/parse-model-line.mjs';

const NOW = Date.parse('2026-12-11T13:50:00Z'); // 20:50 WIB
const iso = (minAgo) => new Date(NOW - minAgo * 60_000).toISOString();
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');

// 12-11 감사 재현: MBP 의 옛 로컬 all.json (v8.11.5 · 1076분 전)
const LOCAL_OLD = { at: iso(1076), runner: 'v8.11.5', ci_runners: [{ name: 'ci-box-storeport-heavy-imac', status: 'offline' }] };
// GitHub runner-status 의 최신 all.json
const GH_RS = {
  at: iso(2), runner: 'v8.11.7',
  hubs: { m1: { current: 'M1-1211-I', model: 'opus' } },
  ci_runners: [
    { name: 'ci-box-storeport-heavy-imac', status: 'offline', busy: false },
    { name: 'ci-box-storeport-light-imac', status: 'online', busy: false },
    { name: 'ci-box-fork-heavy-imac', status: 'online', busy: false },
    { name: 'ci-box-fork-light-imac', status: 'online', busy: false },
    { name: 'Youngkyus-MacBook-Pro-M1', status: 'offline', busy: false },
    { name: 'curiocity-mac-light', status: 'offline', busy: false },
    { name: 'curiocity-mac-fork', status: 'offline', busy: false },
    { name: 'curiocity-mac-fork-light', status: 'offline', busy: false },
  ],
};
const IMAC_OK = { ts: iso(4), runners: { listener_count: 4, worker_count: 0, current: [] } };
const FETCH_OK = { ok: true, okAt: NOW - 20_000, attemptAt: NOW - 20_000 };
const FETCH_FAIL = { ok: false, okAt: NOW - 3 * 3600_000, attemptAt: NOW - 10_000 };

describe('M1-1211-I REQ1 · Air 러너 = GitHub runner-status', () => {
  it('runner-status vs ci-watch-state 중 at 최신 선택', () => {
    const a = pickGhAllJson(GH_RS, { allJson: { at: iso(5), runner: 'v8.11.6' } });
    assert.equal(a.runner, 'v8.11.7'); assert.equal(a._source, 'gh:runner-status');
    const b = pickGhAllJson({ at: iso(30), runner: 'v8.11.6' }, { allJson: { at: iso(1), runner: 'v8.11.7' } });
    assert.equal(b._source, 'gh:ci-watch-state');
    assert.equal(pickGhAllJson(null, null), null);
  });

  it('fetch 성공 + 2분 전 → ok · 버전·heartbeat 분이 GitHub 값', () => {
    const j = judgeAirRunner({ ghAllJson: GH_RS, fetch: FETCH_OK, nowMs: NOW });
    assert.equal(j.state, 'ok'); assert.equal(j.version, 'v8.11.7'); assert.equal(j.hbAgeMin, 2);
  });

  it('fetch 성공 + 15분 전 → stale (진짜 응답 없음)', () => {
    const j = judgeAirRunner({ ghAllJson: { ...GH_RS, at: iso(15) }, fetch: FETCH_OK, nowMs: NOW });
    assert.equal(j.state, 'stale'); assert.equal(j.hbAgeMin, 15);
  });

  it('fetch 실패 → unknown "확인 불가(마지막 성공 HH:MM)" · 응답 없음 아님', () => {
    const j = judgeAirRunner({ ghAllJson: { ...GH_RS, at: iso(1076) }, fetch: FETCH_FAIL, nowMs: NOW });
    assert.equal(j.state, 'unknown');
    assert.match(j.label, /^러너 확인 불가\(마지막 성공 17:50\)$/);
    assert.doesNotMatch(j.label, /응답 없음/);
  });

  it('한 번도 fetch 못 함 + GitHub all.json 없음 → unknown(미조회)', () => {
    const j = judgeAirRunner({ ghAllJson: null, fetch: { ok: null, okAt: null, attemptAt: null }, nowMs: NOW });
    assert.equal(j.state, 'unknown'); assert.match(j.label, /미조회/);
  });

  it('heartbeat_timeout 경보는 stale 일 때만 (tower 가 at 을 지워 넘김)', () => {
    const unknown = { ...LOCAL_OLD, at: null };
    assert.equal(computeRunnerAlerts(unknown, { nowMs: NOW }).alerts.filter(a => a.type === 'heartbeat_timeout').length, 0);
    const stale = { ...GH_RS, at: iso(15) };
    assert.equal(computeRunnerAlerts(stale, { nowMs: NOW }).alerts.filter(a => a.type === 'heartbeat_timeout').length, 1);
  });
});

describe('M1-1211-I REQ2 · iMac CI = main ci-box heartbeat · MBP 꺼짐 정상', () => {
  it('imac.json 4분 전 · listener 4 → online', () => {
    assert.equal(judgeImacCi({ imacJson: IMAC_OK, fetch: FETCH_OK, nowMs: NOW }).state, 'online');
  });
  it('imac.json 20분 전 → stale', () => {
    assert.equal(judgeImacCi({ imacJson: { ...IMAC_OK, ts: iso(20) }, fetch: FETCH_OK, nowMs: NOW }).state, 'stale');
  });
  it('listener 0 → stale', () => {
    assert.equal(judgeImacCi({ imacJson: { ...IMAC_OK, runners: { listener_count: 0 } }, fetch: FETCH_OK, nowMs: NOW }).state, 'stale');
  });
  it('fetch 실패 → unknown (끊김 단정 안 함)', () => {
    assert.equal(judgeImacCi({ imacJson: IMAC_OK, fetch: FETCH_FAIL, nowMs: NOW }).state, 'unknown');
  });

  it('applyMachineTruth: iMac online 이면 storeport-heavy OFF 오표시 제거 · MBP offline → off_expected', () => {
    const out = applyMachineTruth(GH_RS.ci_runners, { state: 'online', listeners: 4 });
    assert.equal(out.length, GH_RS.ci_runners.length, '이미 있으면 안 채움');
    assert.equal(out.find(r => r.name === 'ci-box-storeport-heavy-imac').status, 'online');
    for (const r of out.filter(r => !r.name.startsWith('ci-box-'))) assert.equal(r.status, 'off_expected');
    assert.equal(GH_RS.ci_runners[0].status, 'offline', '입력 불변');
  });

  it('applyMachineTruth: ci_runners 에 iMac 항목 없음(라벨 이름만) + iMac 리스너 4 → iMac 4풀 online 채움', () => {
    const labelsOnly = [{ name: 'mac-heavy', status: 'online' }, { name: 'mac-light', status: 'online' }];
    const out = applyMachineTruth(labelsOnly, { state: 'online', listeners: 4 });
    assert.equal(out.filter(r => r.name.endsWith('-imac') && r.status === 'online').length, 4);
    const ms = buildMachineState({ ci_runners: out }, null);
    assert.equal(ms.get('storeport-heavy').imac.status, 'idle');
    // 리스너 2 · stale · unknown 이면 채우지 않음
    assert.equal(applyMachineTruth(labelsOnly, { state: 'online', listeners: 2 }).length, 2);
    assert.equal(applyMachineTruth(labelsOnly, { state: 'unknown', listeners: 4 }).length, 2);
  });

  it('applyMachineTruth: iMac stale → iMac offline (진짜 끊김은 그대로 빨강)', () => {
    const out = applyMachineTruth(GH_RS.ci_runners, { state: 'stale' });
    assert.ok(out.filter(r => r.name.startsWith('ci-box-')).every(r => r.status === 'offline'));
  });

  it('buildMachineState: MBP 러너가 목록에 아예 없어도 꺼짐(정상) · iMac 없으면 OFF 유지', () => {
    const ms = buildMachineState({ ci_runners: [{ name: 'mac-heavy', status: 'online' }] }, null);
    assert.equal(ms.get('storeport-heavy').mbp.status, 'off_expected');
    assert.equal(ms.get('storeport-heavy').imac.status, 'offline');
  });

  it('buildMachineState: iMac 쉼 · MBP 꺼짐(정상)', () => {
    const ms = buildMachineState({ ci_runners: applyMachineTruth(GH_RS.ci_runners, { state: 'online' }) }, null);
    for (const pool of ['storeport-heavy', 'storeport-light', 'fork-heavy', 'fork-light']) {
      assert.equal(ms.get(pool).imac.status, 'idle', pool);
      assert.equal(ms.get(pool).mbp.status, 'off_expected', pool);
    }
  });
});

describe('M1-1211-I REQ3 · ■주의 blocked claim · 48h 숨김', () => {
  const claims = [
    { id: 'M2-1211-C', state: 'blocked', at: iso(250), note: '타임아웃 전 에스컬레이션 · pane=shell · 리포트 없음 · elapsed=5m' },
    { id: 'R0-1211-A', state: 'blocked', at: iso(500), note: 'claude-foreground-timeout (2nd) · r' },
    { id: 'M3-1119-T', state: 'blocked', at: iso(3), note: 'stale-auto · started 529h 갱신 없음(48h 초과) · 원 at=2026-11-19T13:08:55.239Z · 원 note: x' },
    { id: 'M1-1130-AC', state: 'blocked', at: iso(22 * 60), note: 'runner-v8.11.5 orphan-recover · 리포트 없음 · elapsed=14613m' },
    { id: 'M0-1208-A', state: 'blocked', at: iso(49 * 60), note: '옛 blocked' },
    { id: 'M1-1211-I', state: 'started', at: iso(3), note: 'model=opus' },
    { id: 'M1-1211-D', state: 'done', at: iso(60), note: 'done' },
  ];

  it('claimOriginMs: stale-auto 원 at · elapsed 역산', () => {
    assert.equal(claimOriginMs(claims[2], NOW), Date.parse('2026-11-19T13:08:55.239Z'));
    assert.equal(claimOriginMs(claims[3], NOW), NOW - 22 * 3600_000 - 14613 * 60_000);
    assert.equal(claimOriginMs(claims[1], NOW), NOW - 500 * 60_000);
  });

  it('최근 blocked 2건만 · stale-auto/orphan 장기/49h 숨김 · started/done 제외 · 최신 순', () => {
    const a = computeBlockedClaimAlerts(claims, NOW);
    assert.deepEqual(a.map(x => x.id), ['M2-1211-C', 'R0-1211-A']);
    assert.ok(a.every(x => x.type === 'claim_blocked'));
    assert.match(a[0].msg, /^M2-1211-C blocked · 16:40 WIB · 타임아웃 전 에스컬레이션$/);
  });

  it('47h blocked 는 보임 · 49h 는 숨김 (경계)', () => {
    const a = computeBlockedClaimAlerts([
      { id: 'A', state: 'blocked', at: iso(47 * 60), note: 'x' },
      { id: 'B', state: 'blocked', at: iso(49 * 60), note: 'x' },
    ], NOW);
    assert.deepEqual(a.map(x => x.id), ['A']);
  });

  it('오늘 수동 종결된 옛 프롬프트(M2-1130-S) 는 ID 날짜로 숨김 · 어제 ID 는 보임', () => {
    const a = computeBlockedClaimAlerts([
      { id: 'M2-1130-S', state: 'blocked', at: iso(60), note: '오케 수동 종결 12-11' },
      { id: 'M1-1210-B', state: 'blocked', at: iso(60), note: 'x' },
      { id: 'M1-1211-C', state: 'blocked', at: iso(60), note: 'pane busy' },
    ], NOW);
    assert.deepEqual(a.map(x => x.id).sort(), ['M1-1210-B', 'M1-1211-C']);
  });
});

describe('M1-1211-I REQ5 · 머리 데이터 출처 줄 + renderLayout', () => {
  it('fetch 성공: "데이터 출처: GitHub · 기준 20:49 WIB (0분 전) · Air 러너 갱신 20:48 WIB"', () => {
    const air = judgeAirRunner({ ghAllJson: GH_RS, fetch: FETCH_OK, nowMs: NOW });
    assert.equal(renderSourceLine({ fetch: FETCH_OK, airJudge: air, nowMs: NOW }),
      `데이터 출처: GitHub · 기준 ${fmtWib(FETCH_OK.okAt)} WIB (0분 전) · Air 러너 갱신 20:48 WIB`);
  });
  it('fetch 실패: "확인 불가(마지막 성공 17:50)"', () => {
    assert.match(renderSourceLine({ fetch: FETCH_FAIL, airJudge: null, nowMs: NOW }), /^데이터 출처: GitHub · 확인 불가\(마지막 성공 17:50\)$/);
  });

  const baseData = (over) => ({
    allJson: { ...GH_RS, ci_runners: applyMachineTruth(GH_RS.ci_runners, { state: 'online' }) },
    runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } },
    cloudData: {}, ciAlerts: [], ciDimAlerts: [], timeStr: '20:50', terminalWidth: 140,
    ...over,
  });

  it('renderLayout 머리: GitHub 버전·heartbeat 분 · 둘째 줄 데이터 출처 · 주의에 blocked', () => {
    const air = judgeAirRunner({ ghAllJson: GH_RS, fetch: FETCH_OK, nowMs: NOW });
    const blocked = computeBlockedClaimAlerts([{ id: 'M2-1211-C', state: 'blocked', at: iso(250), note: '타임아웃 · elapsed=5m' }], NOW);
    const lines = renderLayout(baseData({
      airJudge: air, sourceLine: renderSourceLine({ fetch: FETCH_OK, airJudge: air, nowMs: NOW }), runnerAlerts: blocked,
    })).map(strip);
    assert.match(lines[0], /runner v8\.11\.7  heartbeat 2분전/);
    assert.doesNotMatch(lines[0], /v8\.11\.5|1076/);
    assert.match(lines[1], /^  데이터 출처: GitHub · 기준 /);
    assert.ok(lines.some(l => l.includes('■ M2-1211-C blocked')), '주의에 blocked claim');
    assert.ok(lines.some(l => l.includes('꺼짐(정상)')), 'MBP 꺼짐(정상)');
    assert.ok(!lines.some(l => /\bOFF\b/.test(l)), 'OFF 오표시 없음');
  });

  it('renderLayout 머리: fetch 실패 → "러너 확인 불가(...)" · heartbeat 1076분 표시 안 함', () => {
    const air = judgeAirRunner({ ghAllJson: LOCAL_OLD, fetch: FETCH_FAIL, nowMs: NOW });
    const lines = renderLayout(baseData({
      airJudge: air, sourceLine: renderSourceLine({ fetch: FETCH_FAIL, airJudge: air, nowMs: NOW }), runnerAlerts: [],
    })).map(strip);
    assert.match(lines[0], /러너 확인 불가\(마지막 성공 17:50\)/);
    assert.doesNotMatch(lines[0], /heartbeat 1076/);
    assert.ok(!lines.some(l => l.includes('응답 없음')));
  });
});

describe('M1-1211-I · refreshGhTruth 실제 git (임시 리포 · 네트워크 없음)', () => {
  it('origin 에 연결 불가 → fetch.ok=false · throw 안 함', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'm1211i-'));
    try {
      execFileSync('git', ['init', '-q', dir]);
      execFileSync('git', ['-C', dir, 'remote', 'add', 'origin', join(dir, 'nope.git')]);
      _setGhTruthForTest();
      const t = await refreshGhTruth(dir, { force: true });
      assert.equal(t.fetch.ok, false);
      assert.equal(t.allJson, null);
      assert.equal(judgeAirRunner({ ghAllJson: t.allJson, fetch: t.fetch, nowMs: Date.now() }).state, 'unknown');
    } finally { rmSync(dir, { recursive: true, force: true }); _setGhTruthForTest(); }
  });
});

describe('M1-1211-I REQ4 · 러너 모델 파싱 opus/sonnet/없음', () => {
  it('parseModelLine', () => {
    assert.equal(parseModelLine('M2-1211-E\n모델: opus\n왕복: 120'), 'opus');
    assert.equal(parseModelLine('M1-1211-X\n모델: sonnet\n'), 'sonnet');
    assert.equal(parseModelLine('M1-1211-Y\n왕복: 80\n본문'), null);
  });
  it('러너 resolveItemModel (pick·spawn 공용) — selftest 로 실행', () => {
    const out = execFileSync(process.execPath, [new URL('../hub-runner-v8.11.mjs', import.meta.url).pathname, '--selftest-m1211i-model-pick'], { encoding: 'utf8' });
    assert.match(out, /\[selftest-m1211i-model-pick\] OK/);
  });
});
