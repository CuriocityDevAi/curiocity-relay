// M1-1219-FK: ds chat on|off = 주문 대화 구성. 실행: node --test sim/tests/talk-to-order.test.mjs (서버를 띄우지 않는다)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { stepEnv } from '../core/boot/run.mjs';
import { loadAdapter } from '../core/replay/adapter-manifest.mjs';
import { ALWAYS_ON } from '../core/replay/ports.mjs';
import { appReply, parseCommand } from '../../scripts/ds-core.mjs';
import { fullName, startable } from '../../scripts/sim-up.mjs';

const APPS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../apps');
const read = (f) => JSON.parse(fs.readFileSync(path.join(APPS, f), 'utf8'));
const id = fullName('chat'), boot = read(`${id}/boot.json`), { adapter, config } = loadAdapter(path.join(APPS, id));

test('폰에서 친 ds chat on 이 켤 수 있는 구성에 닿는다', () => {
  assert.equal(parseCommand('ds chat on'), 'app-on chat');
  assert.equal(parseCommand('DS Chat off'), 'app-off chat');
  assert.ok(startable().includes(id));
  assert.ok(config.apps.length > 0);
});

test('답에 손님 폰 주소가 첫 줄로 오고, 폰에서 못 여는 주소는 없다', () => {
  const pages = boot.sidecar.data.show.filter((s) => s.path);
  assert.equal(pages[0].label, '손님 폰');
  for (const { path: at } of pages) assert.ok(at.startsWith('/'), at); // 연 문의 주소에 붙는다
  const url = 'https://air.example.ts.net';
  const said = appReply(['떴음 · ' + url + '/', '걸린 시간 3분', ...pages.map((s) => `${s.label}: ${new URL(s.path, url)}`), '관리 화면 비밀번호: PW'].join('\n'));
  assert.ok(said.includes(`손님 폰: ${url}${pages[0].path}`));
  assert.doesNotMatch(said, /PW|127\.0\.0\.1|localhost/);
  // 링크는 손님 폰을 연 주소에서 열린다
  assert.equal(boot.env.ask.CAREAGENT_CUSTOMER_PHONE_SHOP, 'same');
  const front = read('wing/manifest.json').front.routes.find((r) => `${r.prefix}/` === pages[0].path);
  assert.equal(front.to, `http://127.0.0.1:${boot.ports.phone}`);
  assert.equal(front.standalone, true);
});

test('돈 단추의 열쇠는 이 구성에만 있고, 결제사와 AI 는 가짜다', () => {
  const having = fs.readdirSync(APPS).filter((a) => fs.existsSync(path.join(APPS, a, 'boot.json')) && fs.readFileSync(path.join(APPS, a, 'boot.json'), 'utf8').includes('CAREAGENT_CUSTOMER_PHONE_PAY_TOKEN'));
  assert.deepEqual(having, [id]);
  assert.ok(boot.steps.every((s) => !s.by_hand));
  assert.doesNotMatch(JSON.stringify(boot.env), /AI_KEY/);
  const wall = (v) => v.replace('${wall}', boot.vars.wall);
  const servers = Object.fromEntries(boot.steps.filter((s) => s.serve).map((s) => [s.name, Object.assign({}, ...s.env.map((n) => boot.env[n]))]));
  assert.match(wall(servers.commerce.NODE_OPTIONS), /no-outside\.cjs .*fake-xendit\.cjs/);
  for (const [name, env] of Object.entries(servers)) assert.match(wall(env.NODE_OPTIONS), /no-outside\.cjs/, name);
});

test('포트가 상시 자리와 겹치지 않는다', () => {
  for (const p of Object.values(boot.ports)) assert.ok(!ALWAYS_ON.includes(p.port ?? p), String(p.port ?? p));
  assert.equal(adapter.backends.find((b) => b.name === adapter.primary).port_default, boot.ports.commerce);
});

test('사람이 보는 두 화면만 가게 메뉴로 바꾸고, 걷기가 쓰는 견본은 그대로 둔다', () => {
  const at = (r, name) => r.steps.findIndex((s) => s.name === name);
  assert.ok(at(boot, 'menu') > at(boot, 'stores'));
  assert.equal(at(boot, 'nastar'), -1);
  assert.equal(boot.source.needs, 'apps/wing/e2e/shop-menu.mjs');
  const wing = read('wing/boot.json'), menu = wing.steps[at(wing, 'menu')];
  // 이름을 확인하는 단계가 견본을 찾으므로 그 뒤에 바꾼다
  assert.ok(at(wing, 'menu') > at(wing, 'names'));
  assert.ok(!('SHOP_MENU' in stepEnv(wing, menu)));
  assert.equal(stepEnv(wing, menu, true).SHOP_MENU, 'on');
  // 켜지 않았거나 스크립트가 없는 커밋이면 견본으로 뜬다
  const run = (env) => execFileSync(menu.run[0], [...menu.run.slice(1, -1), '/no/such/file.mjs'], { env, encoding: 'utf8' });
  assert.match(run({ PATH: process.env.PATH }), /견본\(사람이/);
  assert.match(run({ PATH: process.env.PATH, SHOP_MENU: 'on' }), /견본\(이 커밋/);
});
