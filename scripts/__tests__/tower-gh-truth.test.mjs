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
import { mkdtempSync, mkdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  pickGhAllJson, judgeAirRunner, judgeImacCi, applyMachineTruth,
  claimOriginMs, computeBlockedClaimAlerts, renderSourceLine, fmtWib,
  refreshGhTruth, _setGhTruthForTest, fetchIntervalMs, STATUS_REFS,
  readLocalAir, sourceLineIsWarn, fmtAge, MANUAL_DEDUPE_MS, BOOT_WAIT_MS,
  applyServerFetchDefault, nextAutoFetchMs,
} from '../watch/gh-truth.mjs';
import { renderLayout, buildMachineState } from '../watch/ci-watch-render.mjs';
import { computeRunnerAlerts } from '../watch/runner-alerts.mjs';
import { parseModelLine } from '../lib/parse-model-line.mjs';
import { ensureSymlink } from '../lib/self-update.mjs';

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
    const ms = buildMachineState({ ci_runners: [{ name: 'some-box', status: 'online' }] }, null);
    assert.equal(ms.get('storeport-heavy').mbp.status, 'off_expected');
    assert.equal(ms.get('storeport-heavy').imac.status, 'offline');
  });

  it('buildMachineState: 종류 이름(mac-heavy)뿐이면 어느 기계인지 모름 → MBP 도 ? (R0-1219-BY · 켜진 맥북을 꺼짐이라 하던 것)', () => {
    const ms = buildMachineState({ ci_runners: [{ name: 'mac-heavy', status: 'online' }] }, null);
    for (const k of ['mbp', 'imac']) assert.deepEqual(ms.get('storeport-heavy')[k], { status: 'offline', job: null, partial: true });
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
    assert.equal(claimOriginMs(claims[2]), Date.parse('2026-11-19T13:08:55.239Z'));
    assert.equal(claimOriginMs(claims[3]), NOW - 22 * 3600_000 - 14613 * 60_000);
    assert.equal(claimOriginMs(claims[1]), NOW - 500 * 60_000);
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

  // M1-1222-B: 번호 속 날짜로 숨기지 않는다 — 옛 번호를 며칠 뒤에도 이어 쓴다.
  describe('M1-1222-B · 번호 1219 를 12-22 에도 쓸 때', () => {
    const now = Date.parse('2026-12-22T04:45:00Z');
    const hAgo = (h) => new Date(now - h * 3600_000).toISOString();
    const ids = (c) => computeBlockedClaimAlerts([{ state: 'blocked', note: 'timeout 60m', ...c }], now).map(x => x.id);

    it('오늘 새벽 멈춘 옛 번호 → 경보에 나옴', () => {
      assert.deepEqual(ids({ id: 'M1-1219-CW', at: '2026-12-21T22:15:14.624Z' }), ['M1-1219-CW']);
    });
    it('50시간 전에 멈춤 → 안 나옴 (번호가 오늘이어도)', () => {
      assert.deepEqual(ids({ id: 'M1-1219-CW', at: hAgo(50) }), []);
      assert.deepEqual(ids({ id: 'M1-1222-A', at: hAgo(50) }), []);
    });
    it('옛 claim 을 오늘 수동 종결 → 원 at= · elapsed= 로 숨김', () => {
      assert.deepEqual(ids({ id: 'M2-1130-S', at: hAgo(1), note: `오케 수동 종결 · 원 at=${hAgo(50)}` }), []);
      assert.deepEqual(ids({ id: 'M2-1130-S', at: hAgo(1), note: 'orphan-recover · elapsed=3000m' }), []);
    });
    it('stale-auto → 안 나옴', () => {
      assert.deepEqual(ids({ id: 'M1-1219-CW', at: hAgo(1), note: 'stale-auto · started 49h 갱신 없음' }), []);
    });
  });
});

describe('M1-1211-I REQ5 · 머리 데이터 출처 줄 + renderLayout', () => {
  it('fetch 성공: "데이터: GitHub 20초 전 (r=새로) · Air 러너 갱신 20:48 WIB"', () => {
    const air = judgeAirRunner({ ghAllJson: GH_RS, fetch: FETCH_OK, nowMs: NOW });
    assert.equal(renderSourceLine({ fetch: FETCH_OK, airJudge: air, nowMs: NOW }),
      '데이터: GitHub 20초 전 (r=새로) · Air 러너 갱신 20:48 WIB');
  });
  it('fetch 실패: "확인 불가(마지막 성공 17:50)"', () => {
    assert.match(renderSourceLine({ fetch: FETCH_FAIL, airJudge: null, nowMs: NOW }), /^데이터: GitHub 확인 불가\(마지막 성공 17:50\) \(r=새로\)$/);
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
    assert.match(lines[1], /^  데이터: GitHub 20초 전 \(r=새로\)/);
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

describe('M1-1211-J · fetch 는 5분에 1번 · 한 번에 3 ref', () => {
  const HOUR = 3600_000;
  const NO_REPO = join(tmpdir(), 'tower-gh-truth-no-such-repo');
  // 가짜 시계로 1시간 · 5초마다 화면 tick. fetch 는 주입한 카운터만 호출(네트워크 없음).
  async function runHour({ manualEveryTick = false } = {}) {
    _setGhTruthForTest();
    let calls = 0;
    const fetchRefs = async () => { calls += 1; };
    for (let t = 0; t < HOUR; t += 5_000) {
      await refreshGhTruth(NO_REPO, { nowMs: NOW + t, manual: manualEveryTick, fetchRefs });
    }
    _setGhTruthForTest();
    return calls;
  }

  it('자동 주기 기본 0(끔) · 환경변수로 켜면 하한 60초', () => {
    assert.equal(fetchIntervalMs({}), 0);
    assert.equal(fetchIntervalMs({ TOWER_GH_FETCH_SEC: 'abc' }), 0);
    assert.equal(fetchIntervalMs({ TOWER_GH_FETCH_SEC: '0' }), 0);
    assert.equal(fetchIntervalMs({ TOWER_GH_FETCH_SEC: '600' }), 600_000);
    assert.equal(fetchIntervalMs({ TOWER_GH_FETCH_SEC: '5' }), 60_000);
  });

  it('시간당: 자동 끔 = 기동 1회뿐 · r 을 5초마다 눌러도 10초에 1회(최대 360)', async () => {
    const prev = process.env.TOWER_GH_FETCH_SEC;
    delete process.env.TOWER_GH_FETCH_SEC;
    try {
      assert.equal(await runHour(), 1);
      assert.equal(await runHour({ manualEveryTick: true }), 360, 'r 연타 상한 = 10초에 1회');
    } finally {
      if (prev !== undefined) process.env.TOWER_GH_FETCH_SEC = prev;
    }
  });

  it('r 키: 10초 지나면 즉시 1회 · 10초 안 중복은 무시 · 자동 호출 없음', async () => {
    _setGhTruthForTest();
    let calls = 0;
    const fetchRefs = async () => { calls += 1; };
    const at = (sec, manual) => refreshGhTruth(NO_REPO, { nowMs: NOW + sec * 1000, manual, fetchRefs });
    await at(0, false);   assert.equal(calls, 1, '기동 fetch');
    await at(5, true);    assert.equal(calls, 1, '10초 안 r 무시');
    await at(3600, false); assert.equal(calls, 1, '자동 호출 없음');
    await at(3600, true); assert.equal(calls, 2);
    await at(3609, true); assert.equal(calls, 2);
    await at(3611, true); assert.equal(calls, 3);
    _setGhTruthForTest();
  });

  it('tower 의 fetch 지점은 하나 — main·runner-status·ci-watch-state 한 번에', () => {
    assert.deepEqual(STATUS_REFS, ['main', 'runner-status', 'ci-watch-state']);
    const src = readFileSync(new URL('../tower.mjs', import.meta.url), 'utf8');
    assert.ok(!/maybeGitFetch|resetFetchGuard/.test(src), 'tower 에 별도 fetch 주기가 있으면 안 됨');
    const views = src.match(/buildExtendedView\(\{[\s\S]*?\}\)/g) || [];
    assert.ok(views.length > 0 && views.every(v => v.includes('skipFetch: true')));
  });

  it('heartbeat 나이 = 사본 받은 시각 기준 → 5분 묵은 사본으로 끊김 오판 없음', () => {
    const okAt = NOW - 5 * 60_000; // 사본 받은 지 5분
    const fetch = { ok: true, okAt, attemptAt: okAt };
    const air = judgeAirRunner({ ghAllJson: { at: iso(12), runner: 'v8.11.8' }, fetch, nowMs: NOW });
    assert.equal(air.state, 'ok'); assert.equal(air.hbAgeMin, 7);
    const imac = judgeImacCi({ imacJson: { ts: iso(13), runners: { listener_count: 4 } }, fetch, nowMs: NOW });
    assert.equal(imac.state, 'online'); assert.equal(imac.hbAgeMin, 8);
    assert.equal(judgeAirRunner({ ghAllJson: { at: iso(16) }, fetch, nowMs: NOW }).state, 'stale');
    assert.equal(judgeImacCi({ imacJson: { ts: iso(18) }, fetch, nowMs: NOW }).state, 'stale');
  });
});

describe('M1-1211-J · 실 홈 ~/.hub-runner 링크 보호 (임시 디렉터리로 검증)', () => {
  it('보호 폴더 안 링크는 git worktree 로 못 바꾼다 · 메인 체크아웃은 허용', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'link-guard-'));
    try {
      const main = join(tmp, 'main'); const wt = join(tmp, 'wt');
      for (const d of [main, wt]) mkdirSync(join(d, 'scripts'), { recursive: true });
      mkdirSync(join(main, '.git'));
      writeFileSync(join(wt, '.git'), 'gitdir: elsewhere\n');
      const protectedRoot = join(tmp, 'home', '.hub-runner');
      const linkPath = join(protectedRoot, 'bin', 'hub-runner.mjs');
      ensureSymlink({ linkPath, targetPath: join(main, 'scripts', 'r.mjs'), protectedRoot });
      assert.throws(() => ensureSymlink({ linkPath, targetPath: join(wt, 'scripts', 'r.mjs'), protectedRoot }), /링크 보호/);
      assert.equal(readlinkSync(linkPath), join(main, 'scripts', 'r.mjs'));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('M1-1212-D · 기동 즉시 fetch + r 즉시 · 자동 끔 · Air 로컬 실시간', () => {
  const NO_REPO = join(tmpdir(), 'tower-gh-truth-no-such-repo');

  it('기동 fetch 가 끝난 뒤에야 첫 사본이 돌아온다 (okAt 기록)', async () => {
    _setGhTruthForTest();
    const order = [];
    const fetchRefs = async () => { await new Promise(r => setTimeout(r, 20)); order.push('fetched'); };
    const t = await refreshGhTruth(NO_REPO, { nowMs: NOW, fetchRefs });
    order.push('first-draw');
    assert.deepEqual(order, ['fetched', 'first-draw']);
    assert.equal(t.fetch.ok, true); assert.equal(t.fetch.okAt, NOW);
    _setGhTruthForTest();
  });

  it('기동 fetch 가 5초 넘게 걸리면 기다리지 않고 "확인 불가" 로 그림', async () => {
    _setGhTruthForTest();
    assert.equal(BOOT_WAIT_MS, 5000);
    const hang = () => new Promise(() => {});
    const t0 = Date.now();
    const t = await refreshGhTruth(NO_REPO, { nowMs: NOW, fetchRefs: hang });
    assert.ok(Date.now() - t0 < 6500);
    assert.equal(t.fetch.ok, false);
    assert.match(renderSourceLine({ fetch: t.fetch, airJudge: null, nowMs: NOW }), /확인 불가/);
    _setGhTruthForTest();
  });

  it('기동 fetch 실패(throw) → ok=false · r 은 10초 뒤 재시도', async () => {
    _setGhTruthForTest();
    let calls = 0;
    const fetchRefs = async () => { calls += 1; throw new Error('offline'); };
    const t = await refreshGhTruth(NO_REPO, { nowMs: NOW, fetchRefs });
    assert.equal(t.fetch.ok, false);
    await refreshGhTruth(NO_REPO, { nowMs: NOW + 11_000, manual: true, fetchRefs });
    assert.equal(calls, 2);
    _setGhTruthForTest();
  });

  it('r 중복 방지 = 10초', () => { assert.equal(MANUAL_DEDUPE_MS, 10_000); });

  it('TOWER_GH_FETCH_SEC 로 켠 경우만 자동 fetch (하한 60초)', async () => {
    const prev = process.env.TOWER_GH_FETCH_SEC;
    process.env.TOWER_GH_FETCH_SEC = '120';
    try {
      _setGhTruthForTest();
      let calls = 0;
      const fetchRefs = async () => { calls += 1; };
      for (let t = 0; t <= 600; t += 5) await refreshGhTruth(NO_REPO, { nowMs: NOW + t * 1000, fetchRefs });
      assert.equal(calls, 6); // 0 · 120 · 240 · 360 · 480 · 600
    } finally {
      if (prev === undefined) delete process.env.TOWER_GH_FETCH_SEC; else process.env.TOWER_GH_FETCH_SEC = prev;
      _setGhTruthForTest();
    }
  });

  const FRESH = { at: iso(1), pid: 4242, runner: 'v8.11.7' };
  it('Air 판별: 호스트명 AIR → 로컬 all.json 이 1차 출처', () => {
    const r = readLocalAir({ nowMs: NOW, hostname: 'AIR-M1', readText: () => JSON.stringify(FRESH), pidAlive: () => false });
    assert.equal(r.isAir, true); assert.equal(r.by, 'hostname'); assert.equal(r.allJson._source, 'local:status-wt');
  });
  it('Air 판별: 호스트명이 달라도 러너 pid 가 살아 있고 10분 안이면 Air', () => {
    const r = readLocalAir({ nowMs: NOW, hostname: 'weird', readText: () => JSON.stringify(FRESH), pidAlive: (p) => p === 4242 });
    assert.equal(r.isAir, true); assert.equal(r.by, 'pid');
  });
  it('MBP(호스트 다름 · pid 없음) 또는 옛 all.json → Air 아님 → GitHub', () => {
    const old = JSON.stringify({ at: iso(1076), pid: 4242 });
    assert.equal(readLocalAir({ nowMs: NOW, hostname: 'Youngkyus-MacBook-Pro', readText: () => old, pidAlive: () => true }).isAir, false);
    assert.equal(readLocalAir({ nowMs: NOW, hostname: 'Youngkyus-MacBook-Pro', readText: () => JSON.stringify(FRESH), pidAlive: () => false }).isAir, false);
    assert.equal(readLocalAir({ nowMs: NOW, hostname: 'AIR-M1', readText: () => { throw new Error('ENOENT'); } }).isAir, false);
  });

  it('머리 줄 문구: GitHub N초 전 (r=새로) · Air 러너 로컬 실시간', () => {
    const line = renderSourceLine({ fetch: { ok: true, okAt: NOW - 12_000 }, airJudge: null, nowMs: NOW, localAir: true });
    assert.equal(line, '데이터: GitHub 12초 전 (r=새로) · Air 러너 로컬 실시간');
    assert.equal(fmtAge(0), '0초 전'); assert.equal(fmtAge(119), '119초 전'); assert.equal(fmtAge(300), '5분 전');
  });
  it('60초 넘으면 노랑(warn) · 이내는 아님 · 확인 불가는 항상 warn', () => {
    assert.equal(sourceLineIsWarn({ fetch: { ok: true, okAt: NOW - 60_000 }, nowMs: NOW }), false);
    assert.equal(sourceLineIsWarn({ fetch: { ok: true, okAt: NOW - 61_000 }, nowMs: NOW }), true);
    assert.equal(sourceLineIsWarn({ fetch: { ok: false, okAt: null }, nowMs: NOW }), true);
  });
  it('renderLayout: sourceLineWarn 이면 노랑 · 아니면 dim', () => {
    const base = { sourceLine: '데이터: GitHub 90초 전 (r=새로) · Air 러너 로컬 실시간' };
    const mk = (warn) => renderLayout({ ...{ allJson: { ...GH_RS, ci_runners: [] }, runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } }, cloudData: {}, ciAlerts: [], ciDimAlerts: [], timeStr: '20:50', terminalWidth: 140 }, ...base, sourceLineWarn: warn }).join('\n');
    assert.match(mk(true), /\x1b\[33m[^\n]*데이터: GitHub 90초 전/);
    assert.doesNotMatch(mk(false), /\x1b\[33m[^\n]*데이터: GitHub 90초 전/);
  });
  it('tower.mjs: 자동 주기 기본 끔 · 키 안내에 r 표시 · 기동 첫 조회', () => {
    const src = readFileSync(new URL('../tower.mjs', import.meta.url), 'utf8');
    assert.match(src, /ghDataFetchedAt === 0 \|\| \(ghInterval > 0/);
    assert.match(src, /r 지금 GitHub 에서 새로/);
    assert.match(src, /KEY_REFRESH_COOLDOWN_MS = 10_000/);
  });
});

describe('M1-1212-I · fetch 실패 뒤 60초 재시도 · 서버 기본 60초', () => {
  // 실제 git: origin 이 없다가(기동 실패) 생기면(복구) 재시도로 받아 온다.
  function makeRepos(tmp) {
    const src = join(tmp, 'src'); const origin = join(tmp, 'origin.git'); const clone = join(tmp, 'clone');
    const git = (...a) => execFileSync('git', a, { stdio: 'pipe' });
    git('init', '-q', '-b', 'main', src);
    const commit = (branch, file, obj) => {
      if (branch !== 'main') git('-C', src, 'checkout', '-q', '--orphan', branch);
      mkdirSync(join(src, file, '..'), { recursive: true });
      writeFileSync(join(src, file), JSON.stringify(obj));
      git('-C', src, 'add', '-A');
      git('-C', src, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', branch);
    };
    commit('main', 'status/ci-box/imac.json', { ts: iso(1), runners: { listener_count: 4 } });
    commit('runner-status', 'all.json', { at: iso(1), pid: 1, runner: 'v8.11.10' });
    commit('ci-watch-state', 'state.json', { allJson: { at: iso(95), pid: 2, runner: 'v8.11.7' } });
    git('init', '-q', clone);
    git('-C', clone, 'remote', 'add', 'origin', origin);
    return { clone, recover: () => git('clone', '-q', '--bare', src, origin) };
  }
  const withEnv = async (val, fn) => {
    const prev = process.env.TOWER_GH_FETCH_SEC;
    if (val === undefined) delete process.env.TOWER_GH_FETCH_SEC; else process.env.TOWER_GH_FETCH_SEC = val;
    _setGhTruthForTest();
    try { await fn(); } finally {
      if (prev === undefined) delete process.env.TOWER_GH_FETCH_SEC; else process.env.TOWER_GH_FETCH_SEC = prev;
      _setGhTruthForTest();
    }
  };

  it('기동 실패 → 60초 뒤 재시도 성공 → airJudge ok · iMac online (자동 주기 끔에서도)', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'm1212i-'));
    try {
      await withEnv(undefined, async () => {
        const { clone, recover } = makeRepos(tmp);
        const at = async (sec) => {
          const nowMs = NOW + sec * 1000;
          const t = await refreshGhTruth(clone, { nowMs });
          return { t, air: judgeAirRunner({ ghAllJson: t.allJson, fetch: t.fetch, nowMs }), imac: judgeImacCi({ imacJson: t.imacJson, fetch: t.fetch, nowMs }) };
        };
        assert.equal((await at(0)).air.state, 'unknown');
        recover();
        assert.equal((await at(30)).air.state, 'unknown', '60초 전에는 재시도 안 함');
        const r = await at(60);
        assert.equal(r.t.fetch.ok, true); assert.equal(r.t.fetch.okAt, NOW + 60_000);
        assert.equal(r.air.state, 'ok'); assert.equal(r.air.version, 'v8.11.10');
        assert.equal(r.imac.state, 'online');
      });
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  });

  it('계속 실패면 분당 1회 · 성공하면 터미널은 다시 자동 fetch 없음', async () => {
    await withEnv(undefined, async () => {
      let calls = 0; let fail = true;
      const fetchRefs = async () => { calls += 1; if (fail) throw new Error('x'); };
      const run = async (from, to) => { for (let s = from; s < to; s += 10) await refreshGhTruth('/no-such', { nowMs: NOW + s * 1000, fetchRefs }); };
      await run(0, 600); assert.equal(calls, 10);
      fail = false;
      await run(600, 4200); assert.equal(calls, 11, '성공 1회 뒤 멈춤');
    });
  });

  it('서버 60초 타이머가 조금 일찍 와도(59초) 건너뛰지 않는다', async () => {
    await withEnv('60', async () => {
      let calls = 0;
      for (let i = 0; i < 10; i++) await refreshGhTruth('/no-such', { nowMs: NOW + i * 59_000, fetchRefs: async () => { calls += 1; } });
      assert.equal(calls, 10);
    });
  });

  it('재시도가 느려도 화면은 5초만 기다리고 · 끝나면 결과가 반영된다', async () => {
    await withEnv(undefined, async () => {
      await refreshGhTruth('/no-such', { nowMs: NOW, fetchRefs: async () => { throw new Error('x'); } });
      let done; const slow = () => new Promise((r) => { done = r; });
      const t0 = Date.now();
      const t = await refreshGhTruth('/no-such', { nowMs: NOW + 60_000, fetchRefs: slow });
      assert.ok(Date.now() - t0 < 6500); assert.equal(t.fetch.ok, false);
      const next = refreshGhTruth('/no-such', { nowMs: NOW + 66_000, fetchRefs: slow });
      done();
      assert.equal((await next).fetch.ok, true);
    });
  });

  it('기본값: 서버 60 · 터미널 0 · 사용자가 준 값(0 포함)은 그대로', () => {
    const env = {}; applyServerFetchDefault(env);
    assert.equal(env.TOWER_GH_FETCH_SEC, '60'); assert.equal(fetchIntervalMs(env), 60_000);
    assert.equal(applyServerFetchDefault({ TOWER_GH_FETCH_SEC: '' }), '60');
    assert.equal(applyServerFetchDefault({ TOWER_GH_FETCH_SEC: '0' }), '0');
    assert.equal(applyServerFetchDefault({ TOWER_GH_FETCH_SEC: '300' }), '300');
    assert.equal(fetchIntervalMs({}), 0);
    assert.equal(nextAutoFetchMs(true, {}), 0); assert.equal(nextAutoFetchMs(false, {}), 60_000);
    assert.equal(nextAutoFetchMs(false, { TOWER_GH_FETCH_SEC: '600' }), 60_000);
  });

  it('server.mjs: tower import 전에 기본값 적용 · state 에 ghFetch 기록 · tower.mjs 는 기본값을 안 건드림', () => {
    const src = readFileSync(new URL('../ci-watch-web/server.mjs', import.meta.url), 'utf8');
    const a = src.indexOf('= applyServerFetchDefault()'); const b = src.indexOf("'tower.mjs'))");
    assert.ok(a > 0 && b > a);
    assert.match(src, /cachedState\.ghFetch = \{ ok, okAt: .*attemptAt: /);
    assert.doesNotMatch(readFileSync(new URL('../tower.mjs', import.meta.url), 'utf8'), /applyServerFetchDefault/);
  });
});
