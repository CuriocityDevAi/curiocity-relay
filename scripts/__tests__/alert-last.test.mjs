// M1-1213-P: 리뷰(R0-1213-AD) blocker 2개 — "넉넉" 뒤 다시 주의가 묻히지 않기 · 늦은 문자까지 쳐서 하루 20통 이하. 문자는 전부 가짜 발송 함수 · 임시 HOME.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, mock, test } from 'node:test';
import { checkAlertWatch, checkLocalMemory } from '../peer-watch.mjs';

const MIN = 60_000;
const T0 = Date.parse('2026-12-13T00:00:00Z');
const M = (o) => ({ total_gb: 16, used_gb: 7, swap_used_gb: 0, pressure: 'normal', ...o });
const OK = M({}); const WARN = M({ pressure: 'warn' }); const CRIT = M({ pressure: 'critical' });

before(() => { mock.method(console, 'log', () => {}); });
after(() => mock.restoreAll());

/**
 * mem(i) 를 5분 간격 n번. up(분) = 그때 발송이 되는가. withImac 이면 iMac 감시 문자도 합친다.
 * @returns 도착한 문자 [분, 첫 줄, 전문]
 */
async function simulate(mem, { n = 576, up = () => true, withImac = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'last-')); const stateFile = join(dir, 's.json'); const imacFile = join(dir, 'x.json'); const got = [];
  for (let i = 0; i < n; i++) {
    const t = i * 5; const now = new Date(T0 + t * MIN); const at = now.toISOString(); const v = { at, ...mem(i) };
    const send = async (text) => { if (!up(t)) return 'failed'; got.push([t, text.split('\n')[0], text]); return 'sent'; };
    await checkLocalMemory({ device: 'Air', now, mem: v, stateFile, running: {}, send });
    if (!withImac) continue;
    const u = JSON.parse(readFileSync(stateFile, 'utf8')).unsent;
    const send_fail = u ? { since: new Date(u.since).toISOString(), result: u.result, kind: u.kind } : null;
    // iMac 은 끊기지 않는다(끊기는 것은 Air 쪽 발송)
    await checkAlertWatch({ device: 'Air', now, stateFile: imacFile, all: { at, mem: v, alert_watch: { at, send_fail } }, send: async (text) => { got.push([t, text.split('\n')[0], text]); return 'sent'; } });
  }
  return got;
}
const worstDay = (got) => Math.max(0, ...got.map(([t]) => got.filter(([u]) => u >= t && u < t + 1440).length));

describe('B1 "다시 넉넉" 뒤 다시 나빠지면 주의 문자가 묻히지 않는다', () => {
  // 주의 15분 → 정상 60분을 4번(문자 8통어치) 한 뒤 계속 나쁨
  const CYCLE = 15; // 5분 칸: 주의 3 + 정상 12
  const BAD_AT = 4 * CYCLE * 5;
  for (const [name, bad] of [['주의', WARN], ['스왑 9GB', M({ swap_used_gb: 9 })]]) {
    test(`그 뒤 ${name} 이 계속`, async () => {
      const got = await simulate((i) => (i < 4 * CYCLE ? (i % CYCLE < 3 ? WARN : OK) : bad), { n: 4 * CYCLE + 48 });
      const lastBefore = got.filter(([t]) => t < BAD_AT).at(-1);
      const next = got.find(([t]) => t >= BAD_AT);
      assert.ok(!/넉넉/.test(lastBefore[1]) || (next && next[0] - BAD_AT <= 60), `"넉넉" 뒤 침묵 ${next ? next[0] - BAD_AT : '끝까지'}분`);
    });
  }
});

describe('B2 늦게 도착한 문자까지 쳐도 24시간 20통 이하', () => {
  const hourly = (i) => (i % 12 === 0 ? CRIT : OK);
  test('매시간 위험 5분 · 발송은 매시간 첫 25분 끊김 (iMac 문자 합산)', async () => {
    const got = await simulate(hourly, { up: (t) => t % 60 >= 25, withImac: true });
    assert.ok(got.some(([, first]) => first.startsWith('늦게 도착한')), '늦은 문자가 나오는 모양이어야 함');
    assert.ok(worstDay(got) <= 20, `${worstDay(got)}통`);
  });
  test('위험/정상 5분씩 · 발송 실패율 50% (15회)', async () => {
    let worst = 0;
    for (let s = 1; s <= 15; s++) {
      let seed = s * 7919; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
      worst = Math.max(worst, worstDay(await simulate((i) => (i % 2 ? OK : CRIT), { up: () => rnd() >= 0.5 })));
    }
    assert.ok(worst <= 20, `${worst}통`);
  });
});

// M2-1213-U: 리뷰(M3-1213-L) blocker — 하루 상한에 걸리는 늦은 문자는 "지금은 … 없음" 으로 안심시키지 않는다
describe('B3 하루 마지막 칸의 늦은 문자', () => {
  test('7통 뒤 위험 발송 1번 실패 → 늦은 문자는 "없어도 괜찮다는 뜻이 아니에요"', async () => {
    const got = await simulate((i) => (i < 60 ? (i % 15 < 3 ? WARN : OK) : i === 60 ? CRIT : OK), { n: 62, up: (t) => t !== 300 });
    assert.equal(got.length, 8, got.map(([t, first]) => `${t} ${first}`).join(' / '));
    const [, first] = got.at(-1);
    assert.ok(first.startsWith('늦게 도착한'), first);
    assert.ok(!first.includes('지금은'), first);
    assert.ok(first.endsWith('오늘은 문자가 많아 이제 "위험" 만 보내요 — 문자가 없어도 괜찮다는 뜻이 아니에요'), first);
  });
});
