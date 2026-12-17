// M0-1217-PA — 보낸 뒤 진짜 상태 사다리 (계획서 docs/plans/sim-stage2-plan-20261217.md 4(d) · 8절).
// 실행: node --test sim/core/shell/__tests__/intake-status.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 셸 스크립트는 모듈이 아니라 전역 함수 — 실제 파일을 그대로 올린다 (브라우저 것은 빈 흉내).
function load(extra = {}) {
  const sections = [];
  const ctx = vm.createContext({
    sidebarSection: (id, fn, title) => sections.push({ id, fn, title }),
    h: (tag, attrs = {}, children = []) => ({ tag, attrs, children: [children].flat(Infinity).filter((c) => c != null) }),
    ...extra,
  });
  vm.runInContext(fs.readFileSync(new URL('../intake.js', import.meta.url), 'utf8') + '\n;globalThis.__t = { intakeStore, intakePending };', ctx);
  return { ctx, sections, store: ctx.__t.intakeStore };
}
const { ctx } = load();
const T0 = Date.parse('2026-12-17T05:00:00Z'); // 12:00 WIB
const SENT = new Date(T0).toISOString();
const MIN = 60_000;
const label = (intake, after, watchAt = null) => ctx.intakeLabel(intake, SENT, watchAt, T0 + after);

describe('intakeLabel — intake 없음', () => {
  it('5분59초 = 보냄 ✓ HH:MM(WIB) · 접수 기다리는 중 · 회색', () => {
    const l = label(null, 5 * MIN + 59_000);
    assert.equal(l.state, 'waiting');
    assert.match(l.text, /^보냄 ✓ 12[.:]00 · 접수 기다리는 중$/);
    assert.equal(l.dot, 'grey');
  });
  it('6분 = 아직 아무도 안 봄 · 6분째 · 주황', () => {
    const l = label(null, 6 * MIN);
    assert.deepEqual({ ...l }, { state: 'unseen', text: '아직 아무도 안 봄 · 6분째', dot: 'orange' });
    assert.equal(label(null, 42 * MIN + 5000).text, '아직 아무도 안 봄 · 42분째');
  });
  it('보낸 시각이 없으면 보내는 중', () => {
    assert.equal(ctx.intakeLabel(null, null, null, T0).state, 'sending');
  });
  // 감시 장치(scripts/sim-channel-watch.mjs · #330)는 값이 같으면 _watch.json 을 30분마다만 새로 쓴다 → 문턱 35분.
  it('감시 장치 기록이 35분 넘게 안 바뀜 = 멈춤 · 빨강 (34분 = 정상 · 35분 딱도 아직 아님 · 36분 = 멈춤)', () => {
    const l = label(null, 0, new Date(T0 - 36 * MIN).toISOString());
    assert.equal(l.state, 'watch-stopped');
    assert.equal(l.text, '감시 장치가 멈춰 있어요 — 오케가 직접 봐야 해요');
    assert.equal(l.dot, 'red');
    assert.equal(label(null, 0, new Date(T0 - 35 * MIN - 1).toISOString()).state, 'watch-stopped');
    assert.equal(label(null, 0, new Date(T0 - 34 * MIN).toISOString()).state, 'waiting');
    assert.equal(label(null, 0, new Date(T0 - 35 * MIN).toISOString()).state, 'waiting');
  });
  it('감시 장치가 30분 주기로 멀쩡히 돌면 그 사이 어느 때도 빨강이 아니다 (31분 = 주기 + 1분 늦음)', () => {
    for (const m of [0, 10, 20, 29, 30, 31]) {
      assert.notEqual(label(null, 0, new Date(T0 - m * MIN).toISOString()).state, 'watch-stopped', m + '분 전 기록');
    }
  });
  it('감시 장치 기록이 아예 없으면 멈춤이라 단정하지 않는다', () => {
    assert.equal(label(null, 2 * MIN, null).state, 'waiting');
    assert.equal(label(null, 7 * MIN, null).state, 'unseen');
  });
  it('🔴 intake 가 없으면 어떤 시각 · 감시 장치 상태에서도 "작업 중" · "오케 확인" 이 안 나온다', () => {
    const watches = [null, 'garbage', new Date(T0).toISOString(), new Date(T0 - 60 * MIN).toISOString()];
    for (const w of watches) {
      for (let m = 0; m <= 180; m += 1) {
        for (const intake of [null, undefined, {}, { state: 'nonsense' }]) {
          const l = label(intake, m * MIN, w);
          assert.doesNotMatch(l.text, /작업 중|오케 확인/, `${m}분 · watch=${w}`);
          assert.notEqual(l.state, 'working');
        }
      }
    }
  });
});

describe('intakeLabel — intake 있음 (감시 장치 기록 그대로)', () => {
  const base = { id: 'BB-1', task: 'M1-1217-A', hub: 'm1' };
  it('received = 접수됨 · 일감 ID (허브) · 파랑', () => {
    const l = label({ ...base, state: 'received' }, 30 * MIN);
    assert.deepEqual({ ...l }, { state: 'received', text: '접수됨 · M1-1217-A (m1)', dot: 'blue' });
  });
  it('working = 작업 중 · 일감 ID · N분째 (at.working 기준) · 움직임', () => {
    const l = label({ ...base, state: 'working', at: { received: new Date(T0).toISOString(), working: new Date(T0 + 3 * MIN).toISOString() } }, 15 * MIN);
    assert.equal(l.state, 'working');
    assert.equal(l.text, '작업 중 · M1-1217-A (m1) · 12분째');
    assert.equal(l.pulse, true);
  });
  it('blocked = 막힘 · 리포트 보기 · 빨강', () => {
    const l = label({ ...base, state: 'blocked' }, MIN);
    assert.equal(l.text, '막힘 · M1-1217-A (m1) — 리포트 보기');
    assert.equal(l.dot, 'red');
  });
  it('answered = 답 옴 · 답 보기 · 초록', () => {
    const l = label({ ...base, state: 'answered', answer: { kind: 'proposal', ref: 'x' } }, MIN);
    assert.equal(l.text, '답 옴 · M1-1217-A (m1) — 답 보기');
    assert.equal(l.dot, 'green');
  });
  it('intake 가 있으면 감시 장치 멈춤 · 6분보다 앞선다', () => {
    const stale = new Date(T0 - 60 * MIN).toISOString();
    assert.equal(label({ ...base, state: 'received' }, 30 * MIN, stale).state, 'received');
  });
  it('옛 확인 파일만 있으면 acked — "오케 확인" 이라 말하지 않음', () => {
    const l = label({ state: 'acked' }, 30 * MIN);
    assert.equal(l.state, 'acked');
    assert.doesNotMatch(l.text, /오케 확인|작업 중/);
  });
});

describe('watchLabel — 사이드바 감시 장치 한 줄', () => {
  it('없음 = 회색 기록 없음 · 3분 전 = 🟢 · 34분 전 = 🟢 · 36분 전 = 🔴 멈춤 · ok:false = 오류', () => {
    assert.deepEqual({ ...ctx.watchLabel(null, T0) }, { state: 'none', text: '감시 장치 기록 없음', dot: 'grey' });
    assert.equal(ctx.watchLabel({ at: new Date(T0 - 3 * MIN).toISOString(), ok: true }, T0).text, '감시 장치 🟢 3분 전');
    assert.equal(ctx.watchLabel({ at: new Date(T0 - 34 * MIN).toISOString(), ok: true }, T0).text, '감시 장치 🟢 34분 전');
    assert.equal(ctx.watchLabel({ at: new Date(T0 - 36 * MIN).toISOString(), ok: true }, T0).state, 'stopped');
    assert.equal(ctx.watchLabel({ at: new Date(T0 - MIN).toISOString(), ok: false }, T0).state, 'error');
  });
});

describe('기억 · 묻기 · 보내기 상태 줄 몫', () => {
  it('화면 번호 → 저장소 번호로 묻고, 묶음 중 가장 늦은 것을 보인다 · 다 답 오면 물을 것 없음', async () => {
    const { ctx: c, store } = load();
    c.intakeTrack(['b1', 'b2'], { b1: 'BB-1', b2: 'BB-2' }, SENT, { b1: '첫째' });
    let asked = null;
    let reply = { ok: true, items: { 'BB-1': { state: 'received', task: 'M1-1' }, 'BB-2': null }, watch: null, acked: [] };
    const fetchJson = async (u) => { asked = u; return reply; };
    assert.equal(await c.intakeRefresh(fetchJson), true);
    assert.equal(asked, '/sim/intake?ids=BB-1,BB-2');
    assert.equal(c.intakeBarLabel(T0 + MIN).state, 'waiting');
    assert.equal(c.intakeBarLabel(T0 + 7 * MIN).state, 'unseen');
    assert.match(c.intakeBarLabel(T0 + 7 * MIN).text, /^말풍선 2개 · 아직 아무도 안 봄/);
    assert.equal(c.__t.intakePending().length, 2);
    reply = { ok: true, items: { 'BB-1': { state: 'answered' }, 'BB-2': { state: 'answered' } }, watch: { at: SENT }, acked: [] };
    await c.intakeRefresh(fetchJson);
    assert.equal(c.__t.intakePending().length, 0);
    assert.equal(store.watch.at, SENT);
  });
  it('서버가 실패하면 있던 값을 지우지 않는다', async () => {
    const { ctx: c, store } = load();
    c.intakeTrack(['b1'], {}, SENT);
    await c.intakeRefresh(async () => ({ ok: true, items: { b1: { state: 'working' } }, watch: null }));
    assert.equal(await c.intakeRefresh(async () => null), false);
    assert.equal(store.items.b1.state, 'working');
  });
  it('사이드바 접수 상태 칸을 sidebarSection 으로 등록한다', () => {
    const { sections } = load();
    assert.deepEqual(sections.map((s) => [s.id, s.title]), [['intake', '접수 상태']]);
    const nodes = sections[0].fn();
    assert.equal(nodes[0].attrs['data-testid-intake-watch'], 'none');
  });
});
