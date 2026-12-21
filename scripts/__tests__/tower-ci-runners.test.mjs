// R0-1219-BY · 러너를 GitHub 목록으로 그리기: 맥북 보임 · 꺼져도 경보 없음 · iMac 은 경보 · 조회 실패 · 0/1/8개
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerOfflineAlerts, mergeRunners, parseGhRunners, renderRunnerLines, shortRunnerName, stripOwnerNames } from '../watch/ci-runners.mjs';
import { applyMachineTruth } from '../watch/gh-truth.mjs';
import { readCiWatchConfig } from '../watch/sources-local.mjs';
import { buildMachineState, renderCiQueueLines } from '../watch/ci-watch-render.mjs';
import { displayWidth, stripAnsi } from '../watch/text-width.mjs';

const SP = 'CuriocityDevAi/storeport';
const FORK = 'CuriocityDevAi/agilo-medusa-pos-fork';
const AT = Date.parse('2026-12-21T00:00:00Z');
const gh = (name, labels, o = {}) => ({ name, status: 'online', busy: false, labels: ['self-hosted', 'macOS', 'ARM64', ...labels].map((l) => ({ name: l })), ...o });
const BOOK = 'Someones-MacBook-Pro-M1';
const book = (o) => gh(BOOK, ['curiocity-mac', 'curiocity-mac-mbp'], o);
const imac = (o) => gh('ci-box-storeport-heavy-imac', ['curiocity-mac', 'curiocity-mac-imac'], o);
const list = (sp, fork = []) => ({ byRepo: { [SP]: sp && parseGhRunners(SP, { runners: sp }, AT), [FORK]: fork && parseGhRunners(FORK, { runners: fork }, AT) } });
// 허브 러너가 실제로 올리는 모양 — 이름이 없다
const KIND_ONLY = [{ name: 'mac-heavy', status: 'online', busy: true }, { name: 'mac-light', status: 'online', busy: false }];
// collectData 처럼 all.json 쪽 이름도 받은 자리에서 뗀다
const job = (runner, pr) => ({ runner: shortRunnerName(runner), repo: SP, pr, job: 'heavy-mac-pos', running_min: 3 });
const all = (g, jobs = [], at = AT) => ({ ci_runners: mergeRunners(KIND_ONLY, g), ci: { data: { at: new Date(at).toISOString(), heavy: { in_progress: jobs }, light: {} } } });
const screen = (g, jobs, W = 120, at = AT) => renderCiQueueLines({ allJson: all(g, jobs, at), ghRunners: g, terminalWidth: W }).map(stripAnsi);
const cell = (g, jobs, at) => buildMachineState(all(g, jobs, at), null).get('storeport-heavy').mbp;

describe('CI 러너 목록', () => {
  it('맥북이 도는 중이면 표와 러너 줄에 PR 번호와 함께 보인다', () => {
    const g = list([book({ busy: true }), imac()]);
    assert.equal(cell(g, [job(BOOK, '#677')]).job.pr, '#677');
    const out = screen(g, [job(BOOK, '#677')]).join('\n');
    assert.match(out, /러너 맥북 {2}storeport-heavy 도는 중 #677/);
    assert.match(out, /러너 iMac {2}storeport-heavy 쉬는 중/);
    assert.doesNotMatch(out, /미분류|꺼짐\(정상\)[^\n]*storeport-heavy/);
  });
  it('바쁜데 무슨 잡인지 모르면 쉼이 아니라 모름', () => {
    const g = list([book({ busy: true })]);
    assert.equal(cell(g).status, 'running');
    assert.match(screen(g).join('\n'), /도는 중 \(무엇인지 아직 모름\)/);
  });
  it('목록이 더 새것이고 안 바쁘면 낡은 잡을 보이지 않는다', () => {
    assert.equal(cell(list([book()]), [job(BOOK, '#1')], AT - 60_000).status, 'idle');
    assert.equal(cell(list([book({ busy: true })]), [job(BOOK, '#1')], AT - 60_000).job.pr, '#1');
    assert.equal(cell(list([book({ busy: true })]), [job(BOOK, '#1')], AT - 3600_000).job, null);
  });
  it('우리 라벨을 다 뗀 러너 = 일 안 받음 · 하나라도 있으면 쉬는 중', () => {
    const g = list([gh(BOOK, [])]);
    assert.equal(cell(g).status, 'no_work');
    assert.match(screen(g).join('\n'), /storeport-heavy 일 안 받음/);
    assert.equal(cell(list([book()])).status, 'idle');
  });
  it('설정이 없으면 맥북은 꺼져도 회색 · 경보 0 · iMac 이 꺼지면 빨강 · 경보 1', () => {
    const off = { status: 'offline' };
    const b = list([book(off), imac()]);
    assert.deepEqual(runnerOfflineAlerts(b), []);
    assert.ok(!renderRunnerLines(b, { paint: (t, c) => `<${c}>${t}` }).join().includes('<red>'));
    const i = list([book(), imac(off)]);
    assert.match(runnerOfflineAlerts(i)[0].msg, /iMac CI 러너 1개 꺼짐.*storeport-heavy/);
    assert.ok(renderRunnerLines(i, { paint: (t, c) => `<${c}>${t}` }).join().includes('<red>꺼짐'));
    const partial = all(i);
    partial.ci.data.partial = true; // 다른 조회가 일부 실패해도 꺼진 것은 꺼진 것
    assert.deepEqual(buildMachineState(partial, null).get('storeport-heavy').imac, { status: 'offline', job: null, partial: false });
  });
  it('GitHub 이 답하지 않으면 화면은 뜨고 맥북을 "꺼짐" 이라고 단정하지 않는다', () => {
    const g = list(null, null);
    assert.deepEqual(runnerOfflineAlerts(g), []);
    const out = screen(g).join('\n');
    assert.match(out, /러너 목록 모름 \(GitHub 조회 실패: storeport · fork\)/);
    assert.doesNotMatch(out, /꺼짐\(정상\)|OFF/);
    assert.equal(parseGhRunners(SP, { message: 'Forbidden' }, AT), null);
    assert.deepEqual(renderRunnerLines(null), []);
    // 한 리포만 실패 — 받은 리포는 그대로
    assert.match(screen(list([book()], null)).join('\n'), /맥북 {2}storeport-heavy 쉬는 중[\s\S]*조회 실패: fork/);
  });
  it('0 · 1 · 8개 · 폭 60 ~ 200 에서 줄이 화면을 넘지 않고 러너가 빠지지 않는다', () => {
    assert.match(screen(list([])).join('\n'), /등록된 러너 없음/);
    for (const n of [0, 1, 8]) {
      const rs = Array.from({ length: n }, (_, i) => (i % 2 ? book({ name: `Someones-MacBook-Pro-${i}` }) : gh(`new-box-${i}`, ['x'])));
      for (const W of [60, 80, 120, 200]) {
        const out = renderRunnerLines(list(rs), { W });
        for (const l of out) assert.ok(displayWidth(l) < W, `${n}개 폭 ${W}: ${l}`);
        assert.equal(out.join('\n').split('쉬는 중').length - 1, n);
      }
    }
  });
  it('사람 이름은 화면과 내보내기 이름에 나오지 않는다', () => {
    assert.equal(shortRunnerName(BOOK), 'MacBook-Pro-M1');
    assert.equal(shortRunnerName('Someones-Mac-mini'), 'Mac-mini');
    const g = list([book(), gh('Someones-Mac-mini', ['x'])]);
    assert.doesNotMatch(screen(g).join('\n'), /Someone/);
    assert.deepEqual(buildMachineState(all(g), null).get('storeport-heavy').unknownRunners, ['Mac-mini']);
  });
  it('받은 자리에서 떼도 우리가 지은 이름 · 리포 · 역할은 그대로다', () => {
    for (const n of ['ci-box-storeport-heavy-imac', 'curiocity-mac-fork-light', 'mac-heavy', 'GitHub Actions 12']) assert.equal(shortRunnerName(n), n);
    assert.equal(shortRunnerName('Someones-MacBookPro'), 'MacBookPro');
    assert.equal(shortRunnerName(shortRunnerName(BOOK)), shortRunnerName(BOOK));
    const raw = { runner: 'v8.11', ci_runners: [{ name: BOOK, busy: true }], ci: { data: { heavy: { in_progress: [{ runner: BOOK, pr: '#1', job: 'fix-imac' }] } } }, err_tail: `svc actions.runner.x.${BOOK} 실패`, n: null };
    assert.deepEqual(stripOwnerNames(raw), { runner: 'v8.11', ci_runners: [{ name: 'MacBook-Pro-M1', busy: true }], ci: { data: { heavy: { in_progress: [{ runner: 'MacBook-Pro-M1', pr: '#1', job: 'fix-imac' }] } } }, err_tail: 'svc actions.runner.x.MacBook-Pro-M1 실패', n: null });
  });
  it('tower 는 러너 목록을 한 곳(5분 주기 함수)에서만 부른다', () => {
    const src = readFileSync(new URL('../tower.mjs', import.meta.url), 'utf8');
    assert.equal(src.split('/actions/runners').length - 1, 1);
    const fn = src.slice(src.indexOf('async function fetchQueuedForRepo'), src.indexOf('async function fetchGhQueueAndCloud'));
    assert.equal(fn.split('ghApi(').length - 1, 2, '리포당 2번 — 전과 같음');
    assert.ok(fn.includes('/actions/runners'));
  });
});

describe('상시 러너 = runner-config.json always_on_runners (M3-1219-CJ)', () => {
  const ON = readCiWatchConfig(fileURLToPath(new URL('../..', import.meta.url))).always_on_runners; // 진짜 설정 파일
  const off = { status: 'offline' };
  const mac = (name, label, o) => gh(name, [label], o);
  const light = (o) => mac('curiocity-mac-light', 'curiocity-mac-light', o);
  const forkOff = [mac('curiocity-mac-fork', 'curiocity-mac-fork', off), mac('curiocity-mac-fork-light', 'curiocity-mac-fork-light', off)];
  const got = (sp, fork = forkOff, cfg = ON) => ({ byRepo: { [SP]: sp && parseGhRunners(SP, { runners: sp }, AT, cfg), [FORK]: fork && parseGhRunners(FORK, { runners: fork }, AT, cfg) } });
  const json = (g, jobs, cfg = ON) => ({ ...all(g, jobs), always_on_runners: cfg });
  const mbp = (g, pool, cfg) => buildMachineState(json(g, [], cfg), null).get(pool).mbp;
  const painted = (g) => renderRunnerLines(g, { W: 200, paint: (t, c) => `<${c}>${t}` }).join('\n');

  it('맥북 storeport 가벼운 러너만 꺼지면 그것만 빨강 · 경보 1 · 무거운 쪽과 fork 는 그대로', () => {
    const g = got([book(), light(off), imac()]);
    assert.deepEqual(runnerOfflineAlerts(g), [{ type: 'mbp_runner_offline', msg: '맥북 CI 러너 1개 꺼짐 (GitHub 기준) · storeport-light' }]);
    assert.equal(mbp(g, 'storeport-light').status, 'offline');
    assert.equal(mbp(g, 'storeport-light').partial, false);
    assert.equal(mbp(g, 'storeport-heavy').status, 'idle');
    assert.match(painted(g), /storeport-light <red>꺼짐/);
    assert.equal(painted(g).split('<red>').length - 1, 1);
  });
  it('fork 맥북 러너만 꺼지면 회색 · 경보 0', () => {
    const g = got([book(), light(), imac()]);
    assert.deepEqual(runnerOfflineAlerts(g), []);
    for (const p of ['fork-heavy', 'fork-light']) assert.equal(mbp(g, p).status, 'off_expected', p);
    assert.match(painted(g), /fork-heavy <dim>꺼짐.*fork-light <dim>꺼짐/);
  });
  it('맥북과 iMac 이 같이 꺼지면 기계마다 경보 하나', () => {
    assert.deepEqual(runnerOfflineAlerts(got([book(off), light(off), imac(off)])).map((a) => a.msg), [
      '맥북 CI 러너 2개 꺼짐 (GitHub 기준) · storeport-heavy · storeport-light', 'iMac CI 러너 1개 꺼짐 (GitHub 기준) · storeport-heavy']);
  });
  it('코드가 아니라 설정이 정한다 — 설정을 뒤집으면 판정도 뒤집힌다', () => {
    const cfg = { mbp: ['fork-heavy'] };
    const g = got([book(off), light(off), imac(off)], forkOff, cfg);
    assert.deepEqual(runnerOfflineAlerts(g).map((a) => a.msg), ['맥북 CI 러너 1개 꺼짐 (GitHub 기준) · fork-heavy']);
    assert.equal(mbp(g, 'storeport-heavy', cfg).status, 'off_expected');
  });
  it('등록이 사라지면 OFF · 목록을 못 받았으면 OFF 가 아니라 모름', () => {
    assert.deepEqual(mbp(got([imac()]), 'storeport-light'), { status: 'offline', job: null, partial: false });
    assert.equal(mbp(got([imac()]), 'fork-light').status, 'off_expected');
    assert.equal(mbp(got(null), 'storeport-light').partial, true);
    assert.deepEqual(runnerOfflineAlerts(got(null)), []);
  });
  it('GitHub 목록 없이 all.json 만 있을 때도 같은 설정을 따른다', () => {
    const out = applyMachineTruth([BOOK, 'curiocity-mac-light', 'curiocity-mac-fork', 'curiocity-mac-fork-light'].map((name) => ({ name, status: 'offline' })), null, ON);
    assert.deepEqual(out.map((r) => r.status), ['offline', 'offline', 'off_expected', 'off_expected']);
  });
  it('가벼운 · 무거운 맥북 러너가 도는 잡 이름이 맥북 칸과 러너 줄에 보인다', () => {
    const g = got([book({ busy: true }), light({ busy: true })]);
    const jobs = [job(BOOK, '#677'), { ...job('curiocity-mac-light', '#9'), job: 'mac-light' }];
    const ms = buildMachineState(json(g, jobs), null);
    assert.equal(ms.get('storeport-heavy').mbp.job.jobName, 'heavy-mac-pos');
    assert.equal(ms.get('storeport-light').mbp.job.jobName, 'mac-light');
    const out = renderCiQueueLines({ allJson: json(g, jobs), ghRunners: g, terminalWidth: 160 }).map(stripAnsi).join('\n');
    assert.match(out, /러너 맥북 .*storeport-heavy 도는 중 #677 heavy-mac-pos · storeport-light 도는 중 #9 mac-light/);
    assert.match(out, /#677·heavy/);
    assert.match(out, /#9·mac-li/); // 표 칸은 14자 — 전체 이름은 러너 줄에
  });
});
