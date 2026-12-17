// M0-1217-PA — readIntake: 감시 장치의 접수 기록(intake/<id>.json · intake/_watch.json) 읽기.
// 실행: node --test sim/core/store/__tests__/intake.test.mjs
import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-intake-'));
const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
let ch;
before(async () => {
  Object.assign(process.env, { SIM_CHANNEL_DIR: dir, SIM_CHANNEL: 'on' });
  delete process.env.SIM_CHANNEL_TEST;
  ch = await import('../channel.mjs');
  put('intake/BB-1.json', JSON.stringify({ id: 'BB-1', task: 'M1-1217-A', hub: 'm1', state: 'working', at: { received: 'a', working: 'b' } }));
  put('intake/BB-2.json', '{ 깨진');
  put('intake/BB-3.json', '[1,2]');
  put('intake/_watch.json', JSON.stringify({ at: '2026-12-17T05:00:00Z', ok: true, version: 'v2', secret: 'x' }));
  put('intake/_test/BB-1.json', JSON.stringify({ id: 'BB-1', state: 'answered' }));
});
afterEach(() => { delete process.env.SIM_CHANNEL_TEST; });
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('readIntake', () => {
  it('여러 id — 있는 것은 그대로 · 없음 · 깨진 json · 배열은 null (던지지 않음)', () => {
    const r = ch.readIntake(['BB-1', 'BB-2', 'BB-3', 'BB-9']);
    assert.equal(r.items['BB-1'].state, 'working');
    assert.equal(r.items['BB-1'].task, 'M1-1217-A');
    assert.equal(r.items['BB-2'], null);
    assert.equal(r.items['BB-3'], null);
    assert.equal(r.items['BB-9'], null);
  });
  it('_watch.json 은 at · ok · version 만', () => {
    assert.deepEqual(ch.readIntake([]).watch, { at: '2026-12-17T05:00:00Z', ok: true, version: 'v2' });
  });
  it('이상한 id(경로 넘기 · _watch · 빈 값 · 문자열 아님)는 묻지 않는다', () => {
    const r = ch.readIntake(['../BB-1', '_watch', '', 7, null, 'BB-1/../BB-1']);
    assert.deepEqual(Object.keys(r.items), []);
    assert.deepEqual(ch.readIntake(undefined).items, {});
  });
  it('시험 모드(SIM_CHANNEL_TEST=1)면 intake/_test/ 를 읽고, 보통 모드는 _test/ 를 안 본다', () => {
    assert.equal(ch.readIntake(['BB-1']).items['BB-1'].state, 'working');
    process.env.SIM_CHANNEL_TEST = '1';
    const r = ch.readIntake(['BB-1']);
    assert.equal(r.items['BB-1'].state, 'answered');
    assert.equal(r.watch, null); // intake/_test/_watch.json 이 없다
  });
  it('채널에 intake/ 가 아예 없으면 모두 null · watch null', () => {
    fs.renameSync(path.join(dir, 'intake'), path.join(dir, 'intake-off'));
    try {
      const r = ch.readIntake(['BB-1']);
      assert.deepEqual(r, { items: { 'BB-1': null }, watch: null });
    } finally { fs.renameSync(path.join(dir, 'intake-off'), path.join(dir, 'intake')); }
  });
});
