// M3-1219-AH: sim/core/walk/run.mjs — 시나리오가 틀리면 걷기 전에 멈추고, 어댑터들의 시나리오는 설정과 맞물린다. (진짜 브라우저로 걷는 것은 설계심을 띄워서 한다)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dayAfter, fillIn, parseArgs, plan, say } from '../run.mjs';
import { loadAdapter } from '../../replay/adapter-manifest.mjs';

const APPS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../apps');
const config = { id: 'app-a', apps: ['one', 'two', 'three'].map((id) => ({ id, label: id, size: { w: 300, h: 300 } })) };
const see = { see: 'title', text: 'hi' };
const scenario = (steps, more = {}) => ({ timezone: 'Asia/Jakarta', lane: 'one', walks: [{ id: 'w', steps }], ...more });

test('날짜는 그 시간대의 오늘부터 센다 — 컴퓨터의 시간대가 아니다', () => {
  const late = new Date('2026-12-30T17:30:00Z'); // 자카르타는 이미 31일
  assert.equal(dayAfter(0, 'Asia/Jakarta', late), '2026-12-31');
  assert.equal(dayAfter(4, 'Asia/Jakarta', late), '2027-01-04');
  assert.equal(dayAfter(0, 'UTC', late), '2026-12-30');
});

test('값을 채운다 · 모르는 이름이면 멈춘다', () => {
  assert.deepEqual(fillIn({ a: ['${x}-${day:2}', 3, true] }, { x: 'k' }, (n) => `d${n}`), { a: ['k-d2', 3, true] });
  assert.throws(() => fillIn('${nope}', {}, () => ''), /모르는 값 이름 \$\{nope\}/);
});

test('묶음을 펴고 · 걷기의 값이 앞서고 · 레인 셋을 다 쓸 수 있다', () => {
  const s = scenario([{ use: 'p' }, { lane: 'three', click: 'go' }], { vars: { word: 'halo' }, parts: { p: [{ see: 'title', text: '${word}' }, { lane: 'two', none: 'x' }] } });
  s.walks.push({ id: 'en', vars: { word: 'hello' }, steps: [{ use: 'p' }] });
  const [first, second] = plan(s, config);
  assert.deepEqual(first.steps, [{ see: 'title', text: 'halo', lane: 'one' }, { lane: 'two', none: 'x' }, { lane: 'three', click: 'go' }]);
  assert.equal(second.steps[0].text, 'hello');
  assert.equal(say(first.steps[0]), 'one · see title text=halo');
});

for (const [why, steps, want, more] of [
  ['없는 칸', [see, { lane: 'four', click: 'x' }], /칸 'four' 이 설정에 없음/],
  ['할 일이 둘', [see, { click: 'x', see: 'y' }], /할 일이 하나여야 함/],
  ['잘못 쓴 칸 이름', [{ see: 'x', txt: 'hi' }], /모르는 칸 txt/],
  ['없는 묶음', [see, { use: 'nope' }], /묶음 'nope' 이 없음/],
  ['자기를 부르는 묶음', [see, { use: 'p' }], /자기를 다시 부름/, { parts: { p: [{ use: 'p' }] } }],
  ['자리 없음', [see, { click: { name: 'x' } }], /click 의 자리가 틀림/],
  ['넣을 값 없음', [see, { fill: 'x' }], /value 가 없음/],
  ['값이 두 곳에서', [see, { fill: 'x', value: 'a', from: 'b' }], /value 와 from 은 하나만/, { values: 'f' }],
  ['시작 기록을 안 적고 from', [see, { fill: 'x', from: 'a.b' }], /values 가 있어야 함/],
  ['보는 단계가 없음', [{ click: 'x' }], /보는 단계\(see\)가 하나도 없음/],
  ['시간대 없이 날짜', [{ see: 'd-${day:1}' }], /timezone 이 있어야 함/, { timezone: undefined }],
]) test(`틀린 시나리오 · ${why}`, () => assert.throws(() => plan(scenario(steps, more), config), want));

test('시작 기록에서 읽는 값(비밀번호)은 단계 글에 안 나온다', () => {
  const [w] = plan(scenario([see, { fill: { placeholder: 'Password' }, from: 'admin.password' }], { values: '${HOME}/x.json' }), config);
  assert.equal(say(w.steps[1]), 'one · fill Password from=admin.password');
});

test('브라우저는 아는 것만 · 안 적으면 chromium', () => {
  assert.equal(parseArgs(['dir', '--url', 'http://127.0.0.1:9/']).browser, 'chromium');
  assert.equal(parseArgs(['dir', '--url', 'http://127.0.0.1:9/', '--browser', 'webkit']).browser, 'webkit');
  assert.throws(() => parseArgs(['dir', '--url', 'http://127.0.0.1:9/', '--browser', 'ie']), /모르는 브라우저: ie/);
});

test('이 컴퓨터 밖의 주소는 걷지 않는다', () => {
  assert.equal(parseArgs(['dir', '--url', 'http://127.0.0.1:9/', '--look']).look, true);
  assert.throws(() => parseArgs(['dir', '--url', 'https://example.com/']), /이 컴퓨터에 띄운 설계심만/);
  assert.throws(() => parseArgs(['dir']), /사용법/);
  assert.throws(() => parseArgs(['dir', '--url', 'http://localhost/', '--nope', '1']), /모르는 인자: --nope/);
});

for (const id of fs.readdirSync(APPS).filter((d) => fs.existsSync(path.join(APPS, d, 'e2e/walks.json')))) test(`${id} · 시나리오가 설정과 맞물리고 모든 칸을 쓴다`, () => {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(APPS, id, f), 'utf8')), { config: cfg } = loadAdapter(path.join(APPS, id)); // M3-1219-BK: 걷기 도구(run.mjs main)와 같게 읽는다 — 구성 어댑터는 sim.config.json 의 apps 가 비어 있고 칸은 compose 가 가져온다
  const walks = plan(read('e2e/walks.json'), cfg), used = new Set(walks.flatMap((w) => w.steps.map((s) => s.lane)));
  assert.deepEqual(cfg.apps.map((a) => a.id).filter((l) => !used.has(l)), []);
  for (const w of walks) assert.ok(w.steps.some((s) => s.shot), `${w.id} 에 사진이 없음`);
});
