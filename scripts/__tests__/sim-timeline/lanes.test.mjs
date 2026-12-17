// M2-1217-AN — lanes.mjs 는 설정만 보고 레인을 고른다 (레인 수 · 이름 무관). 실행: node --test scripts/__tests__/sim-timeline/lanes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allLanes, drawnLanes, servedHere, slashCases } from './lanes.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const served = (id) => ({ config: JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps', id, 'sim.config.json'), 'utf8')) });
const three = { config: { apps: [{ id: 'aa', label: '하나' }, { id: 'bb', label: '둘', mountPath: '/b-web/' }, { id: 'cc', label: '셋', externalUrl: 'http://x/' }] } };

test('레인 3개 — 모든 레인 · 레인마다 리다이렉트 두 줄 · externalUrl 레인은 서빙 대상 아님', () => {
  assert.deepEqual(allLanes(three).map((l) => l.id), ['aa', 'bb', 'cc']);
  assert.deepEqual(slashCases(allLanes(three)), [
    ['/aa', '/aa/'], ['/aa?x=1', '/aa/?x=1'], ['/bb', '/bb/'], ['/bb?x=1', '/bb/?x=1'], ['/cc', '/cc/'], ['/cc?x=1', '/cc/?x=1'],
  ]);
  assert.deepEqual(allLanes(three).filter(servedHere).map((l) => l.id), ['aa', 'bb']);
});

test('그리는 레인 = selected_lanes · 비면 전부 (순서는 설정 순서)', () => {
  assert.deepEqual(drawnLanes({ ...three, selected_lanes: ['cc', 'bb'] }).map((l) => l.id), ['bb', 'cc']);
  assert.deepEqual(drawnLanes({ ...three, selected_lanes: [] }).map((l) => l.id), ['aa', 'bb', 'cc']);
  assert.deepEqual(drawnLanes({}), []);
});

test('sim/apps 의 실제 설정 전부 — 앱 이름을 시험에 박지 않아도 레인이 나온다', () => {
  const ids = fs.readdirSync(path.join(ROOT, 'sim/apps')).filter((id) => fs.existsSync(path.join(ROOT, 'sim/apps', id, 'sim.config.json')));
  assert.ok(ids.includes('sample-toy'));
  for (const id of ids) {
    const lanes = allLanes(served(id));
    assert.ok(lanes.length >= 2, id);
    assert.equal(slashCases(lanes).length, lanes.length * 2, id);
  }
  assert.deepEqual(allLanes(served('sample-toy')).filter(servedHere), []); // 견본 앱은 다른 서버가 띄운다
});
