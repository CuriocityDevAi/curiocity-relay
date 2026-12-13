// M1-1214-L (relay #300 재리뷰 blocker) — 화면 이름은 다르지만 한 화면에 같이 보이는 것. 앱마다 sim.config.json 의 screens_together 와 fixtures/overlap-pairs.json 을 읽어 본다.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { partBook, readPartBook } from '../parts.mjs';

const APPS = path.resolve(import.meta.dirname, '../../../apps');
const read = (...rel) => { const f = path.join(APPS, ...rel); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
const mapped = fs.readdirSync(APPS).filter((app) => read(app, 'build/action-map.json')?.screens?.length);

it('화면 지도가 있는 앱이 하나는 있다', () => assert.ok(mapped.length));

for (const app of mapped) describe(app, () => {
  const { screens } = read(app, 'build/action-map.json'), together = read(app, 'sim.config.json')?.screens_together;
  const grouped = (together?.groups ?? []).flatMap((g) => g.screens), alone = Object.keys(together?.alone ?? {});
  const ids = new Map(screens.map((s) => [s.id, s.app]));

  it('지도의 화면은 모두 같이 보이는지 따져 봤다 — 새 화면은 screens_together 의 groups 에 묶거나 alone 에 적는다', () => {
    assert.deepEqual([...ids.keys()].filter((id) => !grouped.includes(id) && !alone.includes(id)), []);
  });
  it('묶음 표에 지도에 없는 화면 · 묶였는데 혼자라고 적은 화면 · 앱이 섞인 묶음이 없다', () => {
    const shared = together.shared_parts.filter((p) => p.screens !== '*');
    assert.deepEqual([...grouped, ...alone, ...shared.flatMap((p) => p.screens)].filter((id) => !ids.has(id)), []);
    assert.deepEqual(alone.filter((id) => grouped.includes(id)), []);
    assert.deepEqual(together.groups.filter((g) => g.screens.length < 2 || new Set(g.screens.map((id) => ids.get(id))).size > 1), []);
    assert.deepEqual(shared.filter((p) => p.screens.some((id) => ids.get(id) !== p.app)), []);
  });
  it('아직 안 따져 본 화면은 어디와도 같이 보인다고 보고 묻는다', () => {
    const known = screens.find((s) => s.id === alone[0]), b = partBook({ screens: [...screens, { id: 'new.screen', name: '새 화면', app: known.app }], together });
    const whole = (screen) => b.part({ app: known.app, screen, testid: '(screen)' });
    assert.equal(b.overlap(whole('new.screen'), whole(known.id)), 'screen');
  });

  const book = readPartBook(app), of = (text) => { const [lane, screen, testid] = text.split('|'); return book.part({ app: lane, screen, testid }); };
  for (const { a, b, why } of read(app, 'fixtures/overlap-pairs.json')?.pairs ?? []) it(`기록 없이 ${a} + ${b} → ${why ?? '안 묻는다'}`, () => {
    assert.deepEqual([book.overlap(of(a), of(b)), book.overlap(of(b), of(a))], [why, why]);
  });
});
