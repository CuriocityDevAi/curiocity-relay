// M3-1219-BK — 가게 한 벌 걷기(sim/apps/one-shop/e2e/walks.json)가 계획서의 연동 다섯 가지를 다 걷고, 아직 안 되는 것을 초록으로 꾸미지 않는지 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plan } from '../core/walk/run.mjs';
import { loadAdapter } from '../core/replay/adapter-manifest.mjs';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../apps/one-shop'), HERE = path.join(DIR, 'e2e');
const scenario = JSON.parse(fs.readFileSync(path.join(HERE, 'walks.json'), 'utf8'));
const { config } = loadAdapter(DIR);

test('연동 다섯 가지(①~⑤)가 한 걷기씩 있다', () => {
  assert.deepEqual(scenario.walks.map((w) => w.id.split('-')[0]), ['1', '2', '3', '4', '5']);
  for (const [i, w] of scenario.walks.entries()) assert.ok(w.title.startsWith('①②③④⑤'[i]), `${w.id} 제목이 계획서 번호로 시작하지 않음`);
});

test('걷기는 설정의 모든 칸을 쓰고 걷기마다 사진이 있다 (칸 수 · 이름을 짐작하지 않음)', () => {
  const walks = plan(scenario, config), used = new Set(walks.flatMap((w) => w.steps.map((s) => s.lane)));
  assert.ok(config.apps.length >= 2);
  assert.deepEqual(config.apps.map((a) => a.id).filter((l) => !used.has(l)), []);
  for (const w of walks) assert.ok(w.steps.some((s) => s.shot), `${w.id} 에 사진이 없음`);
});

test('아직 안 되는 것(not_yet)은 까닭 · 고칠 주인 · 어느 걷기의 것인지가 있고, 걷기에 섞이지 않는다', () => {
  const ids = new Set(scenario.walks.map((w) => w.id));
  assert.ok(scenario.not_yet.length > 0);
  for (const n of scenario.not_yet) {
    assert.ok(n.why && n.owner, `${n.id}: why · owner 가 비었음`);
    assert.ok(ids.has(n.of), `${n.id}: of '${n.of}' 걷기가 없음`);
    assert.ok(!ids.has(n.id), `${n.id}: 걷기에도 있음 — 초록으로 꾸민 것`);
  }
});

test('not_yet 의 단계도 걷기 도구가 읽을 수 있다 — 제품이 고쳐지면 walks 로 옮기기만 하면 된다', () => {
  const promoted = plan({ ...scenario, walks: scenario.not_yet.map(({ id, steps }) => ({ id, steps })) }, config);
  assert.equal(promoted.length, scenario.not_yet.length);
});

test('담기는 늘 화면이 준비된 것(픽업 칸 · 눌리는 단추)을 본 다음 누르고, 담겼다는 글을 본다 (M3-1219-BM)', () => {
  const adds = plan(scenario, config).flatMap(({ id, steps }) => steps.map((s, i) => ({ id, steps, i })).filter(({ i }) => steps[i].click === 'add-product-button'));
  assert.ok(adds.length >= 3);
  for (const { id, steps, i } of adds) {
    assert.equal(steps[i - 2].see, 'product-pickup', id);
    assert.deepEqual([steps[i - 1].see, steps[i - 1].disabled], ['add-product-button', false], id);
    assert.equal(steps[i + 1].see, 'add-product-done', id);
  }
});
