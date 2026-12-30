// M1-1219-FK: ds chat on|off = 주문 대화 구성. 실행: node --test sim/tests/talk-to-order.test.mjs (서버를 띄우지 않는다)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadAdapter } from '../core/replay/adapter-manifest.mjs';
import { ALWAYS_ON } from '../core/replay/ports.mjs';
import { appReply, parseCommand, splitReply } from '../../scripts/ds-core.mjs';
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

test('답에 손님 폰 주소가 첫 줄로 오고 시험용 로그인 값도 온다 · 폰에서 못 여는 주소와 진짜 열쇠는 없다', () => {
  const pages = boot.sidecar.data.show.filter((s) => s.path);
  assert.equal(pages[0].label, '손님 폰');
  for (const { path: at } of pages) assert.ok(at.startsWith('/'), at); // 연 문의 주소에 붙는다
  const url = 'https://air.example.ts.net';
  const REAL = 'made-up-real-key-1a2b3c'; // 지어낸 값
  const said = appReply(['떴음 · ' + url + '/', '걸린 시간 3분', ...pages.map((s) => `${s.label}: ${new URL(s.path, url)}`), '관리 화면 비밀번호: PW', `상담창 AI: ${REAL}`, 'AI 열쇠: KEY-LINE'].join('\n'));
  assert.ok(said.includes(`손님 폰: ${url}${pages[0].path}`));
  // 폰에 닿는 것 = 설명 글 + 값 말풍선. 시험용 로그인 값은 온다(M1-1219-IS) · 진짜 열쇠는 어느 쪽에도 없다
  const { text, cards } = splitReply(said, [REAL]), sent = [text, ...cards.map((c) => c.value)].join('\n');
  assert.equal(cards.find((c) => c.label === '관리 화면 비밀번호')?.value, 'PW');
  assert.ok(cards.some((c) => c.label === '손님 폰' && c.value === `${url}${pages[0].path}`));
  assert.doesNotMatch(sent + JSON.stringify(boot.sidecar.data.show), /127\.0\.0\.1|localhost/); // 켜기 글에 찍히는 다른 줄도
  for (const key of [REAL, 'KEY-LINE']) assert.ok(!sent.includes(key), key);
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

test('사람이 보는 두 화면의 상품은 씨앗에 등록된 것뿐이다', () => {
  for (const recipe of [boot, read('wing/boot.json')]) {
    const runs = recipe.steps.filter((s) => s.run).map((s) => s.run.join(' '));
    assert.equal(runs.filter((r) => r.includes('/seed-soopsok.ts')).length, 1);
    // 상품을 더 넣는 시험용 스크립트를 부르지 않는다
    assert.deepEqual(runs.filter((r) => /chat-to-order-shop|shop-menu/.test(r)), []);
  }
});
