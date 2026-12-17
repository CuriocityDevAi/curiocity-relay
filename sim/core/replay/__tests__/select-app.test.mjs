// M0-1217-PB (설계심 범용화 U1): 재생기 app 거름 — 다른 앱 길은 목록에서 빠지고 · 콕 집으면 "다른 앱 길" 오류
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathDirs, selectPaths } from '../select.mjs';

let ch;
const put = (rel, meta) => { fs.mkdirSync(path.join(ch, rel), { recursive: true }); fs.writeFileSync(path.join(ch, rel, 'path.json'), JSON.stringify(meta)); };
const ids = (rows) => rows.map((r) => r.id).sort();

before(() => {
  ch = fs.mkdtempSync(path.join(os.tmpdir(), 'sel-app-'));
  put('paths/old-plain', { name: '옛 · app_id 없음' });
  put('paths/old-a', { name: '옛 · a', app_id: 'app-a' });
  put('paths/old-b', { name: '옛 · b', app_id: 'app-b' });
  put('paths/app-a/new-a', { name: '새 · a' });
  put('paths/app-b/new-b', { name: '새 · b' });
  put('paths/dup', { name: '옛 dup' });
  put('paths/app-a/dup', { name: '새 dup' });
  put('paths/_test/t', { name: '시험' });
});
after(() => fs.rmSync(ch, { recursive: true, force: true }));

describe('selectPaths app 거름 (U1)', () => {
  it('app 을 안 주면 예전처럼 옛 자리 전부 (storeport · fork sim-replay 그대로)', () => {
    assert.deepEqual(ids(selectPaths(ch)), ['dup', 'old-a', 'old-b', 'old-plain']);
  });

  it('legacy_flat 어댑터 = 새 자리 + 옛 자리의 app_id 없는 것 · 자기 app_id 것 · 다른 앱 것은 빠짐', () => {
    assert.deepEqual(ids(selectPaths(ch, { app: 'app-a', legacyFlat: true })), ['dup', 'new-a', 'old-a', 'old-plain']);
  });

  it('같은 id 는 새 자리 것', () => {
    assert.equal(pathDirs(ch, { app: 'app-a', legacyFlat: true }).mine.get('dup'), path.join(ch, 'paths', 'app-a', 'dup'));
    assert.equal(selectPaths(ch, { app: 'app-a', legacyFlat: true, ids: ['dup'] })[0].name, '새 dup');
  });

  it('legacy_flat 없는 어댑터는 옛 자리의 app_id 없는 길을 안 본다', () => {
    assert.deepEqual(ids(selectPaths(ch, { app: 'app-b' })), ['new-b', 'old-b']);
  });

  it('ids 로 다른 앱 길을 콕 집으면 "다른 앱 길" 오류', () => {
    assert.throws(() => selectPaths(ch, { app: 'app-b', ids: ['old-a'] }), /다른 앱 길: old-a\(app-a\)/);
    assert.throws(() => selectPaths(ch, { app: 'app-a', legacyFlat: true, ids: ['new-b'] }), /채널에 없는 길: new-b/);
    assert.throws(() => selectPaths(ch, { app: 'app-b', ids: ['old-plain'] }), /다른 앱 길/);
  });
});
