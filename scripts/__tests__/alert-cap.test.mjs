// M2-1213-R: 리뷰(M3-1213-A)에 남은 지적 + 문자 글자 수 상한. 문자는 전부 가짜 발송 함수 · 임시 HOME.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, mock, test } from 'node:test';
import { checkAlertWatch, checkLocalMemory, sendTelegram } from '../peer-watch.mjs';
import * as W from '../watch/mem-watch.mjs';

const MIN = 60_000;
const T0 = Date.parse('2026-12-13T00:00:00Z');
const iso = (ms) => new Date(ms).toISOString();
const M = (o) => ({ total_gb: 16, used_gb: 7, swap_used_gb: 0, pressure: 'normal', ...o });
const OK = M({}); const CRIT = M({ pressure: 'critical' }); const BAD_READ = M({ pressure: null });
const tmp = (p) => mkdtempSync(join(tmpdir(), p));

before(() => { mock.method(console, 'log', () => {}); mock.method(console, 'error', () => {}); });
after(() => mock.restoreAll());

/** mem(i) 를 5분 간격 n번 넣고 [분, 문자, mem] 목록 */
async function simulate(mem, n = 576) {
  const stateFile = join(tmp('cap-'), 's.json'); const got = [];
  for (let i = 0; i < n; i++) {
    const now = new Date(T0 + i * 5 * MIN); const v = mem(i);
    await checkLocalMemory({ device: 'Air', now, mem: v && { at: now.toISOString(), ...v }, stateFile, running: {}, send: async (text) => { got.push([i * 5, text, v]); return 'sent'; } });
  }
  return got;
}
const worstDay = (got) => Math.max(0, ...got.map(([t]) => got.filter(([u]) => u >= t && u < t + 1440).length));
/** 위험을 읽을 수 있는 구간에서 문자가 없던 가장 긴 시간(분) */
function critSilence(got, mem, n = 576) {
  let last = null; let worst = 0;
  for (let i = 0; i < n; i++) {
    const v = mem(i);
    if (v?.pressure !== 'critical') continue;
    const t = i * 5;
    if (got.some(([u]) => u === t)) last = t;
    else if (last != null) worst = Math.max(worst, t - Math.max(...got.filter(([u]) => u <= t).map(([u]) => u)));
  }
  return worst;
}

describe('B1 하루 통수: 어떤 모양에서도 24시간 20통 이하', () => {
  const SHAPES = {
    '매시간 위험 5분 · 정상 55분': (i) => (i % 12 === 0 ? CRIT : OK),
    '위험과 정상이 5분씩 · 스왑 0↔5GB': (i) => (i % 2 ? M({ swap_used_gb: 5 }) : CRIT),
    '정상 · 읽기 실패 35분 / 성공 15분': (i) => (i % 10 < 7 ? BAD_READ : OK),
    '위험 · 읽기 실패 35분 / 성공 15분': (i) => (i % 10 < 7 ? BAD_READ : CRIT),
    '정상 · 읽기 실패 35분 / 성공 15분 (값 전부 없음)': (i) => (i % 10 < 7 ? null : OK),
  };
  for (const [name, mem] of Object.entries(SHAPES)) {
    test(name, async () => {
      const got = await simulate(mem);
      assert.ok(worstDay(got) <= 20, `${worstDay(got)}통`);
      assert.ok(got.length >= 2, '조용해지면 안 됨');
      assert.ok(critSilence(got, mem) <= 125, `위험 중 침묵 ${critSilence(got, mem)}분`);
    });
  }
  test('무작위 모양 60개: 최대 20통 이하 · 위험 중 침묵 125분 이하', async () => {
    let seed = 7; const rnd = (k) => { seed = (seed * 48271) % 2147483647; return seed % k; };
    const kinds = [OK, CRIT, BAD_READ, M({ pressure: 'warn' }), M({ swap_used_gb: 5 }), M({ swap_used_gb: 0.7 })];
    for (let s = 0; s < 60; s++) {
      const seq = [];
      while (seq.length < 576) { const v = kinds[rnd(kinds.length)]; for (let j = 1 + rnd(9); j > 0; j--) seq.push(v); }
      const mem = (i) => seq[i];
      const got = await simulate(mem);
      assert.ok(worstDay(got) <= 20, `#${s} ${worstDay(got)}통`);
      assert.ok(critSilence(got, mem) <= 125, `#${s} 침묵 ${critSilence(got, mem)}분`);
    }
  });
  test('iMac ⑨⑪: 40분 멈춤 · 10분 정상 되풀이 48시간 → 하루 10통 이하(상한 8 + 12시간 간격) · 상한에서 마지막 문자는 "다시 정상" 이 아니다', async () => {
    const stateFile = join(tmp('capw-'), 'x.json'); const got = [];
    for (let i = 0; i < 576; i++) {
      const now = new Date(T0 + i * 5 * MIN);
      const beatAge = i % 10 < 8 ? 31 + (i % 10) * 5 : 1;
      await checkAlertWatch({ device: 'Air', now, stateFile, all: { at: now.toISOString(), mem: OK, alert_watch: { at: iso(now - beatAge * MIN), send_fail: null } }, send: async (t) => { got.push([i * 5, t]); return 'sent'; } });
    }
    assert.ok(worstDay(got) <= W.DAY_CAP + 2, `${worstDay(got)}통`);
    const day1 = got.filter(([t]) => t < 1440);
    assert.match(day1.at(-1)[1], /멈췄거나/);
    assert.ok(got.some(([t]) => t >= 1440), '다음 날에도 알림');
  });
});

describe('nit 1·2 — iMac 문자 ⑩⑪ 전문', () => {
  const run = async (steps) => {
    const stateFile = join(tmp('capm-'), 'x.json'); const got = [];
    for (const [min, fail] of steps) {
      const now = new Date(T0 + min * MIN);
      await checkAlertWatch({ device: 'Air', now, stateFile, all: { at: now.toISOString(), mem: M({ swap_used_gb: 1.1 }), hubs: {}, alert_watch: { at: now.toISOString(), send_fail: fail && { since: iso(T0 - 12 * MIN), result: 'failed', kind: 'pressure-critical' } } }, send: async (t) => { got.push(t); return 'sent'; } });
    }
    return got;
  };
  test('⑩ 못 보냄 · ⑪ 돌아옴', async () => {
    const [cant, back] = await run([[0, true], [20, false]]);
    assert.equal(cant, [
      'Air 가 경보 문자를 보내려다 계속 실패하고 있어요 — Air 가 위험해져도 문자가 안 갈 수 있어요',
      '숫자: 12분째 실패(텔레그램에 연결이 안 되거나 거절됨) · 못 보낸 문자: 메모리가 거의 바닥 · 지금 Air 에서 잰 값: 메모리 부족 신호 없음 · 스왑(디스크를 빌려 쓴 양) 1.1GB',
      '급한 정도: 지금 조치 — 이 문자는 iMac 이 대신 보낸 거예요. Air 문자가 다시 나가면 알려 드려요',
      '지금 도는 것: 허브 없음 · 설계심 확인 안 됨',
      '할 일: 이 봇에 답장하거나 오케 창에 "Air 텔레그램 문자가 안 나가, 고쳐줘"',
    ].join('\n'));
    assert.equal(back, [
      'Air 메모리 경보 장치가 다시 정상이에요 — 위험하면 다시 문자가 가요',
      '숫자: 첫 문자 뒤 20분 만에 돌아옴 · 지금 Air 에서 잰 값: 메모리 부족 신호 없음 · 스왑(디스크를 빌려 쓴 양) 1.1GB',
      '급한 정도: 끝난 일 — 지켜볼 것 없음',
      '지금 도는 것: 허브 없음 · 설계심 확인 안 됨',
      '할 일: 아무것도 안 해도 돼요',
    ].join('\n'));
  });
});

test('nit 3 — 저장이 막힌 채 메모리가 정상이면 "다시 넉넉" 을 되풀이하지 않고, 저장되면 1통', async () => {
  const stateFile = join(tmp('cap3-'), 's.json'); const got = [];
  const tick = (i, mem) => { const now = new Date(T0 + i * 5 * MIN); return checkLocalMemory({ device: 'Air', now, mem: { at: now.toISOString(), ...mem }, stateFile, running: {}, send: async (t) => { got.push(t); return 'sent'; } }); };
  for (let i = 0; i < 7; i++) await tick(i, i ? OK : CRIT);
  chmodSync(dirname(stateFile), 0o555);
  for (let i = 7; i < 288; i++) await tick(i, OK);
  assert.equal(got.length, 1, `${got.length}통`);
  chmodSync(dirname(stateFile), 0o755);
  for (let i = 288; i < 300; i++) await tick(i, OK);
  assert.equal(got.length, 2); assert.match(got[1], /다시 넉넉해졌어요/);
});

test('nit 4 — 못 보낸 "위험" 은 "못 읽음" 문자가 먼저 나가도 늦게라도 도착한다', async () => {
  const stateFile = join(tmp('cap4-'), 's.json'); const got = []; let up = false;
  const tick = (i, mem) => { const now = new Date(T0 + i * 5 * MIN); return checkLocalMemory({ device: 'Air', now, mem: { at: now.toISOString(), ...mem }, stateFile, running: {}, send: async (t) => { if (!up) return 'failed'; got.push(t); return 'sent'; } }); };
  await tick(0, CRIT);
  for (let i = 1; i < 7; i++) await tick(i, BAD_READ);
  up = true;
  for (let i = 7; i < 12; i++) await tick(i, BAD_READ);
  assert.ok(got.some((t) => /못 읽고 있어요/.test(t.split('\n')[0])));
  assert.ok(got.some((t) => /^늦게 도착한 문자[\s\S]*거의 바닥났어요/.test(t)), got.map((t) => t.split('\n')[0]).join(' | '));
});

test('nit 5 — iMac 에서 --status 의 "미설치" 는 정상이라고 적혀 나온다', () => {
  const home = tmp('cap5-'); const bin = join(home, 'bin'); mkdirSync(bin);
  writeFileSync(join(bin, 'launchctl'), '#!/bin/sh\nexit 1\n'); chmodSync(join(bin, 'launchctl'), 0o755);
  const r = spawnSync('/bin/bash', [new URL('../peer-watch-install.sh', import.meta.url).pathname, '--status'], { encoding: 'utf8', env: { HOME: home, PATH: `${bin}:/usr/bin:/bin` } });
  assert.match(r.stdout, /미설치.*iMac 에서는 정상/);
  assert.match(r.stdout, /telegram: 없음/);
});

describe('문자 글자 수 상한', () => {
  const LIMIT = 4096;
  const five = (facts, hubs = '허브 1개(m0 M0-1213-A)') => ['Air 경보 장치가 멈췄어요', `숫자: ${facts}`, '급한 정도: 지금 조치', `지금 도는 것: ${hubs}`, '할 일: 오케 창에 "고쳐줘"'].join('\n');
  /** 전체 길이(UTF-16)가 n 인 5줄 문자 · ch 로 채움 */
  const sized = (n, ch) => { const room = n - five('').length; return five(ch.repeat(Math.floor(room / ch.length)) + 'x'.repeat(room % ch.length)); };
  for (const [label, ch] of [['영문', 'a'], ['한글', '가'], ['이모지', '🔥']]) {
    test(`${label}: 한도 −1 · 한도는 그대로, 한도 +1 은 잘림`, () => {
      for (const n of [LIMIT - 1, LIMIT]) { const t = sized(n, ch); assert.equal(t.length, n); assert.equal(W.clampText(t), t); }
      const over = sized(LIMIT + 1, ch); const cut = W.clampText(over);
      assert.equal(over.length, LIMIT + 1);
      assert.ok(cut.length <= LIMIT, `${cut.length}`);
      const lines = cut.split('\n');
      assert.deepEqual(lines.slice(0, 3), ['Air 경보 장치가 멈췄어요', '지금 도는 것: 허브 1개(m0 M0-1213-A)', '할 일: 오케 창에 "고쳐줘"']);
      assert.equal(lines.at(-1), W.CUT_NOTE);
      assert.ok(cut.isWellFormed(), '이모지가 반으로 잘리면 안 됨');
    });
  }
  test('앞자리 줄 자체가 길어도 무엇 · 허브 · 할 일이 모두 남는다', () => {
    const cut = W.clampText(five('가'.repeat(5000), '허브 '.repeat(3000)));
    assert.ok(cut.length <= LIMIT);
    assert.match(cut, /^Air 경보 장치가 멈췄어요\n지금 도는 것: 허브[^\n]*…\n할 일: 오케 창에 "고쳐줘"\n/);
  });
  test('늦게 도착한 문자: 머리말과 "무슨 일" 이 함께 남는다', () => {
    const cut = W.clampText(W.lateMessage({ at: T0, text: five('가'.repeat(5000)) }, OK));
    assert.match(cut, /^늦게 도착한 문자[^\n]*\nAir 경보 장치가 멈췄어요\n지금 도는 것: [^\n]*\n할 일: /);
  });
  test('5줄 모양이 아니면 앞을 남기고 뒤(로그 꼬리)를 자른다', () => {
    const cut = W.clampText(`[Air] 러너 막힘 — ${'로그 '.repeat(3000)}끝`);
    assert.ok(cut.length <= LIMIT && cut.startsWith('[Air] 러너 막힘') && cut.endsWith(W.CUT_NOTE) && !cut.includes('끝\n'));
  });
  test('sendTelegram 이 실제로 보내는 본문이 잘린다', async () => {
    const home = tmp('cap6-'); mkdirSync(join(home, '.peer-watch'));
    writeFileSync(join(home, '.peer-watch/telegram.env'), 'TELEGRAM_BOT_TOKEN=fake-for-test\nTELEGRAM_CHAT_ID=900000001\n');
    const oldHome = process.env.HOME; process.env.HOME = home; let body;
    const f = mock.method(globalThis, 'fetch', async (_u, o) => { body = JSON.parse(o.body).text; return { ok: true, json: async () => ({}) }; });
    try { assert.equal(await sendTelegram(sized(LIMIT + 500, '가')), 'sent'); } finally { process.env.HOME = oldHome; f.mock.restore(); }
    assert.ok(body.length <= LIMIT && body.endsWith(W.CUT_NOTE));
  });
});
