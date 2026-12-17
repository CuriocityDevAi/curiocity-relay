// M0-1217-S — 접수 기록(intake)을 서버와 감시 장치가 같은 규칙으로 읽는다 (#334 리뷰 nit 2 · 4 · 5).
//  - 서버 = sim/core/store/channel.mjs readIntake · 감시 장치 = scripts/sim-channel-watch.mjs readIntake
//  - 같은 채널 폴더에 옛 자리(intake/<id>.json) · 새 자리(intake/<app>/<id>.json)를 심고 두 함수가 같은 답을 내는지 본다.
// 실행: node --test sim/core/store/__tests__/channel-intake-app.test.mjs
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APP = 'app-a'; // 시험용 앱 이름 (아무 이름이나)
const OTHER = 'app-b';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-intake-app-'));
const put = (rel, rec) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), JSON.stringify(rec)); };
let ch, watch;
before(async () => {
  Object.assign(process.env, { SIM_CHANNEL_DIR: dir, SIM_CHANNEL: 'on' });
  delete process.env.SIM_CHANNEL_TEST;
  delete process.env.SIM_CHANNEL_LAYOUT;
  ch = await import('../channel.mjs');
  watch = await import('../../../../scripts/sim-channel-watch.mjs');
  ch.setChannelApp(APP);
});
after(() => { ch.setChannelApp(null); fs.rmSync(dir, { recursive: true, force: true }); });

/** 두 쪽이 고른 기록 → 어디서 왔나('old' | 'new' | null) */
const both = (id) => {
  const s = ch.readIntake([id]).items[id];
  const w = watch.readIntake(dir, APP, id);
  return { server: s?.from ?? null, watch: w?.from ?? null };
};

// 옛/새 × received/working/answered/없음 = 16칸. 규칙: 한 쪽만 answered 면 answered · 그 밖에는 새 자리 → 옛 자리 → null.
const STATES = ['received', 'working', 'answered', null];
const expect = (o, n) => {
  if (o === 'answered' && n !== 'answered') return 'old';
  if (n) return 'new';
  return o ? 'old' : null;
};

describe('규칙 표 — 서버와 감시 장치가 같은 것을 고른다 (nit 2)', () => {
  let k = 0;
  for (const o of STATES) for (const n of STATES) {
    const id = `BB-20261217-0000-t${k++}`;
    it(`옛=${o ?? '없음'} · 새=${n ?? '없음'} → ${expect(o, n) ?? 'null'}`, () => {
      if (o) put(`intake/${id}.json`, { id, state: o, from: 'old' });
      if (n) put(`intake/${APP}/${id}.json`, { id, app: APP, state: n, from: 'new' });
      const want = expect(o, n);
      assert.deepEqual(both(id), { server: want, watch: want });
    });
  }
});

describe('새 자리 읽기 (nit 4)', () => {
  it('intake/<app>/<id>.json 만 있으면 서버가 그 상태를 돌려준다', () => {
    const id = 'BB-20261217-0001-n1';
    put(`intake/${APP}/${id}.json`, { id, app: APP, state: 'working', task: 'T-1', from: 'new' });
    const r = ch.readIntake([id]).items[id];
    assert.equal(r.state, 'working');
    assert.equal(r.task, 'T-1');
  });
  it('다른 앱 자리 intake/<other>/<id>.json 은 읽지 않는다 (서버 · 감시 장치 둘 다 null)', () => {
    const id = 'BB-20261217-0001-n2';
    put(`intake/${OTHER}/${id}.json`, { id, app: OTHER, state: 'answered', from: 'new' });
    assert.equal(ch.readIntake([id]).items[id], null);
    assert.equal(watch.readIntake(dir, APP, id), null);
  });
});

describe('옛 자리 앱 거름 (nit 5)', () => {
  const cases = [
    ['app 이 다른 앱', { app: OTHER }, null],
    ['app_id 가 다른 앱', { app_id: OTHER }, null],
    ['app_id 가 이 앱 (app 은 달라도 app_id 먼저)', { app_id: APP, app: OTHER }, 'old'],
    ['app 이 이 앱', { app: APP }, 'old'],
    ['이름표 없음 → 지금처럼 읽음', {}, 'old'],
  ];
  cases.forEach(([name, tag, want], i) => {
    it(`${name} → ${want ?? 'null'}`, () => {
      const id = `BB-20261217-0002-a${i}`;
      put(`intake/${id}.json`, { id, state: 'answered', from: 'old', ...tag });
      assert.deepEqual(both(id), { server: want, watch: want });
    });
  });
  it('다른 앱의 옛 answered 는 이 앱 새 자리 working 을 이기지 못한다', () => {
    const id = 'BB-20261217-0002-b1';
    put(`intake/${id}.json`, { id, app: OTHER, state: 'answered', from: 'old' });
    put(`intake/${APP}/${id}.json`, { id, app: APP, state: 'working', from: 'new' });
    assert.deepEqual(both(id), { server: 'new', watch: 'new' });
  });
  it('앱을 안 정한 서버(setChannelApp(null))는 예전대로 옛 자리만 · 거르지 않는다', () => {
    const id = 'BB-20261217-0002-c1';
    put(`intake/${id}.json`, { id, app: OTHER, state: 'received', from: 'old' });
    put(`intake/${APP}/${id}.json`, { id, app: APP, state: 'working', from: 'new' });
    ch.setChannelApp(null);
    try { assert.equal(ch.readIntake([id]).items[id]?.from, 'old'); } finally { ch.setChannelApp(APP); }
  });
});

describe('pickIntake — 깨진 값', () => {
  it('배열 · 문자열 · null 은 기록이 아니다', () => {
    assert.equal(ch.pickIntake([1], 'x', APP), null);
    assert.deepEqual(ch.pickIntake(null, { state: 'working' }, APP), { state: 'working' });
    assert.deepEqual(ch.pickIntake([1], { state: 'working' }, APP), { state: 'working' });
  });
});
