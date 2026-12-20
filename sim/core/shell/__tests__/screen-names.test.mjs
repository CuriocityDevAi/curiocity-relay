// M2-1219-AW — 설정 apps[].screen_names 의 주소 → 이름. 실행: node --test sim/core/shell/__tests__/screen-names.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APPS = path.resolve(HERE, '../../../apps');
const source = fs.readFileSync(path.join(HERE, '../renderer.js'), 'utf8');
const cut = (name) => source.match(new RegExp(`^function ${name}\\([\\s\\S]*?^}`, 'm'))[0];
const namer = (apps) => new Function('state', ['shortenScreenPath', '_pathBase', '_pathMatches', '_resolveScreenObj', 'screenNameByPath', 'timelineScreenName'].map(cut).join('\n') + '\nreturn timelineScreenName;')({ config: { apps } });

const LANES = ['one', 'two', 'three'].map((id) => ({ id, screen_names: [{ path: '/a', name: `${id} 처음` }, { path: '/a/b/*', name: `${id} 상세` }, { path: '/a/b/new', name: `${id} 새로` }] }));
test('레인 셋 모두 자기 이름표를 쓴다 · 그대로 맞는 것 · 아래 전부 · 긴 것 우선', () => {
  const name = namer(LANES);
  for (const { id } of LANES) {
    const at = (screen, screens = []) => name(screens, { app: id, screen });
    assert.equal(at('/a'), `${id} 처음`);
    assert.equal(at('/a/?x=1'), `${id} 처음`);
    assert.equal(at('/a/b/7'), `${id} 상세`);
    assert.equal(at('/a/b/new'), `${id} 새로`);
    assert.equal(at('/a/zzz'), '알 수 없는 화면 (/a/zzz)'); // 윗 주소 이름을 붙이지 않는다
    assert.equal(at('/a', [{ app: id, id: 's', name: '지도 이름', paths: ['/a'] }]), '지도 이름'); // 지도가 먼저
  }
  assert.equal(name([], { app: 'nope', screen: '/a' }), '알 수 없는 화면 (/a)');
});

test('어댑터들의 이름표는 빈 이름 · 겹친 주소가 없고, 이름표가 있는 칸은 첫 주소의 이름을 안다', () => {
  for (const id of fs.readdirSync(APPS)) {
    const file = path.join(APPS, id, 'sim.config.json');
    if (!fs.existsSync(file)) continue;
    const { apps } = JSON.parse(fs.readFileSync(file, 'utf8')), name = namer(apps);
    for (const lane of apps.filter((a) => a.screen_names)) {
      assert.ok(lane.screen_names.every((r) => r.path.startsWith('/') && r.name.trim()), `${id} ${lane.id}`);
      assert.equal(new Set(lane.screen_names.map((r) => r.path)).size, lane.screen_names.length, `${id} ${lane.id} 겹친 주소`);
      if (lane.externalUrl) assert.ok(!name([], { app: lane.id, screen: lane.externalUrl }).startsWith('알 수 없는'), `${id} ${lane.id}`);
    }
  }
});

test('걷기 시나리오가 주소로 바로 여는 화면은 모두 이름이 있다', () => {
  for (const id of fs.readdirSync(APPS)) {
    const file = path.join(APPS, id, 'e2e/walks.json');
    if (!fs.existsSync(file)) continue;
    const { lane, walks, parts = {} } = JSON.parse(fs.readFileSync(file, 'utf8')), { apps } = JSON.parse(fs.readFileSync(path.join(APPS, id, 'sim.config.json'), 'utf8')), name = namer(apps);
    for (const step of [...walks.flatMap((w) => w.steps), ...Object.values(parts).flat()].filter((s) => s.go)) {
      const got = name([], { app: step.lane ?? lane, screen: step.go });
      assert.ok(!got.startsWith('알 수 없는'), `${id}: ${got}`);
    }
  }
});
