// M0-1219-BT — Wing 의 묻기 칸을 켜는 레시피: 화면을 띄우지 않고 설정과 상담봇 자리지킴이만 본다.  실행: node --test sim/verify/wing-ask.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createFront, resolveFront } from '../core/front/front.mjs';
import { runRequests } from '../core/boot/http-steps.mjs';
import { UNKNOWN, checkRecipe, fill, madeUp, stepEnv } from '../core/boot/run.mjs';

const APPS = path.resolve(import.meta.dirname, '../apps');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(APPS, f), 'utf8'));
const recipe = readJson('wing/boot.json'), at = (name) => recipe.steps.findIndex((s) => s.name === name), step = (name) => recipe.steps[at(name)];
const portsOf = (r) => Object.values(r.ports).map((p) => p.port ?? p);

/** 띄울 때처럼 값을 채운다. */
function filled(src, port, staff = 6) {
  const vars = { HOME: '/h', app: 'wing', app_dir: '/a', run: '/r', started_by: '시험으로 켬', src, 'port.ask': port, 'port.staff': staff, 'port.commerce': 1, 'port.wing': 2, 'port.front': 3, 'port.db': 4 };
  for (const n of recipe.secrets) vars[n] = madeUp();
  for (const [k, v] of Object.entries(recipe.vars)) vars[k] = fill(v, vars);
  return vars;
}

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const answers = async (port, want, ms = 15_000) => { for (const until = Date.now() + ms; Date.now() < until; await new Promise((r) => setTimeout(r, 150))) { const got = await fetch(`http://127.0.0.1:${port}/`).then((r) => r.status, () => 0); if (got === want) return true; } return false; };

test('비밀값은 켤 때마다 새로 만들고, 어떤 명령 줄 · 시작 기록 · 굽는 단계에도 들어가지 않는다', () => {
  assert.deepEqual(checkRecipe(recipe), []);
  const vars = filled('/s', 5), secret = vars.ask_secret;
  assert.ok(secret.length >= 32, `${secret.length}자`);
  assert.notEqual(secret, filled('/s', 5).ask_secret);
  Object.assign(vars, { by_hand: false, door: 'x', mail_on: 'x', login_on: 'x', pay_on: 'x', member_on: 'x', member2_on: 'x', ask_ai: 'x', answers: 'x', staff_phone: 'x', 'pg.url': 'x', 'pg.bin': 'x', new_pk: 'x', sha7: 'x' });
  for (const s of recipe.steps) for (const kind of ['run', 'serve']) if (s[kind]) assert.ok(!JSON.stringify(fill(s[kind], vars)).includes(secret), s.name);
  assert.ok(!JSON.stringify(fill(recipe.sidecar, vars)).includes(secret));
  const holds = recipe.steps.filter((s) => Array.isArray(s.env) && s.env.some((n) => JSON.stringify(fill(recipe.env[n], vars)).includes(secret))).map((s) => s.name);
  assert.deepEqual(holds, ['ask-key', 'wing']);
});

test('상담봇이 Wing 보다 먼저 뜨고, 넷이 서로 맞는다 · 화면의 부름이 앞단까지 간다', () => {
  assert.ok(at('ask-key') < at('ask') && at('ask') < at('wing'));
  const vars = filled('/s', 5), bot = fill(recipe.env.ask, vars), wing = fill(recipe.env['wing-run'], { ...vars });
  assert.equal(wing.WING_ASK, 'on');
  assert.equal(new URL(wing.WING_ASK_URL).port, String(bot.CAREAGENT_WEB_CHAT_PORT));
  assert.equal(wing.WING_ASK_APP_ID, bot.CAREAGENT_WEB_CHAT_APPS);
  assert.equal(wing.WING_ASK_SECRET, fill(recipe.env['ask-key'], vars).ASK_KEY);
  const keys = (byHand) => Object.entries(fill(stepEnv(recipe, step('ask'), byHand), vars)).filter(([k]) => k.includes('AI_KEY'));
  assert.deepEqual(keys(false), [], '걷기 · CI 에는 열쇠 자리가 안 간다');
  assert.deepEqual(keys(true), [['CAREAGENT_AI_KEY_FILE', '/h/.config/curiocity/app-keys/careagent-admin']], 'AI 열쇠는 값이 아니라 파일의 자리만');
  const manifest = readJson('wing/manifest.json');
  assert.ok(manifest.backends.find((b) => b.name === manifest.front.backend).proxy_prefixes.includes('/api/ask'));
});

// M0-1219-DL
test('남의 AI 열쇠 자리를 쓰는 허락은 Wing 상담봇 하나뿐이다', () => {
  const { apps } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'shared-keys.json'), 'utf8'));
  assert.deepEqual(Object.entries(apps).map(([app, { made_up: _, ...grant }]) => [app, grant]), [['wing', { owner: 'careagent-admin', step: 'ask', group: 'ask-ai', name: 'CAREAGENT_AI_KEY_FILE' }]]);
  assert.ok(!Object.values(apps).some((a) => a.made_up.some((k) => /AI_KEY|ANTHROPIC/.test(k))), 'AI 열쇠는 지어낸 값 칸이 될 수 없다');
});

for (const [name, mode, want] of [['열쇠 파일이 없음', null, 200], ['열쇠 파일의 권한이 644', 0o644, 404], ['가짜 열쇠 파일이 600', 0o600, 200]])
  test(`${name} → ${want === 200 ? '상담봇이 뜬다' : '상담봇은 멈추고 빈 자리가 답해 Wing 은 묻기 칸 없이 뜬다'}`, async () => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-key-')), port = await freePort(), vars = { ...filled(home, port), HOME: home };
    const env = fill(stepEnv(recipe, step('ask'), true), vars), file = env.CAREAGENT_AI_KEY_FILE;
    assert.ok(file.startsWith(home));
    fs.mkdirSync(path.join(home, 'apps/careagent-brain/src/web-chat'), { recursive: true }); fs.writeFileSync(path.join(home, 'apps/careagent-brain/src/web-chat/serve.ts'), '');
    if (mode) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, 'made-up'); fs.chmodSync(file, mode); }
    // 상담봇 대신: 받은 자리의 권한만 보고, 600 이 아니면 진짜처럼 멈춘다
    const bot = 'const s = require("fs").statSync(process.env.CAREAGENT_AI_KEY_FILE, { throwIfNoEntry: false }); if (s && (s.mode & 0o777) !== 0o600) process.exit(1); require("http").createServer((q, r) => r.end()).listen(process.env.CAREAGENT_WEB_CHAT_PORT, "127.0.0.1")';
    const [sh, c, script, name0] = fill(step('ask').serve, vars);
    const p = spawn(sh, [c, script, name0, 'node', '-e', bot], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, ...env } });
    try { assert.ok(await answers(port, want)); assert.equal(p.exitCode, null); } finally { process.kill(-p.pid, 'SIGTERM'); fs.rmSync(home, { recursive: true, force: true }); }
  });

// M0-1219-DM
test('시작 기록이 사람이 켰는지와 어느 AI 인지를 말한다', () => {
  assert.equal(recipe.sidecar.data.by_hand, '${by_hand}'); // 걷기가 이것을 보고 멈춘다
  assert.ok(recipe.sidecar.data.show.some((s) => s.value === '${ask_ai}'));
  assert.equal(new RegExp(step('ask').capture.ask_ai, 'm').exec('x\n웹 상담창 AI: 가짜 (까닭)\ny')[1], '가짜 (까닭)');
});

test('사람이 켠 설계심은 걷지 않는다 — 브라우저를 열기 전에 멈춘다', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'walk-hand-')), f = path.join(home, '.hub-runner/sim-boot/wing-p8386.json');
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify({ by_hand: true }));
    const env = { ...process.env, HOME: home }; delete env.SIM_WING_COMMERCE_PORT;
    const r = spawnSync('node', [path.join(APPS, '../core/walk/run.mjs'), path.join(APPS, 'wing'), '--url', 'http://127.0.0.1:9/', '--only', '8-ask', '--out', path.join(home, 'out')], { encoding: 'utf8', env });
    assert.equal(r.status, 2, r.stderr); assert.match(r.stderr, /사람이 켠 설계심이라 걷지 않는다/);
    assert.equal(fs.existsSync(path.join(home, 'out')), false);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('상담봇 관리자 앱(ds care)과 포트가 겹치지 않는다', () => {
  const care = [...portsOf(readJson('careagent-admin/boot.json')), ...readJson('careagent-admin/manifest.json').backends.map((b) => b.port_default)];
  assert.deepEqual(portsOf(recipe).filter((p) => care.includes(p)), []);
});

// M2-1219-DC — "how big is the size?" 에 답할 값
test('시험 케이크의 크기: 단위가 있고, 걷기 시험이 누르는 이름이 남고, 하나는 비어 있고, 상품 서버보다 먼저 들어간다', () => {
  const { options, metadata, none } = readJson('wing/seed/sizes.json'), handles = readJson('wing/seed/names.json').rows.map((r) => r.handle);
  assert.ok(options.length > 1 && metadata.length && none.length);
  for (const { was, size } of options) assert.match(size, new RegExp(`^${was} \\d+ cm$`));
  for (const { values } of metadata) { assert.match(values.size, /^\d+ cm$/); assert.match(values.serves, /\d/); }
  for (const h of [...metadata.map((m) => m.handle), ...none]) assert.ok(handles.includes(h), h);
  assert.ok(!metadata.some((m) => none.includes(m.handle)));
  const taps = readJson('wing/e2e/walks.json').walks.find((w) => w.id === '4-big-order').steps.filter((s) => s.click?.in === 'product-options').map((s) => s.click.name);
  for (const name of taps) assert.equal(options.filter((o) => o.size.includes(name)).length, 1, name);
  assert.ok(at('products') < at('sizes') && at('sizes') < at('commerce'));
});

// M2-1219-DD — 크기 값은 덤이다: 못 넣어도 부트가 멈추지 않는다(부트 러너는 run 단계가 0 이 아니면 전부 치우고 멈춘다)
test('크기 값 넣기가 실패해도 단계는 0 으로 끝나고 알림 한 줄을 남긴다 · 되면 조용하다', () => {
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-sizes-'));
  const go = (code) => {
    fs.writeFileSync(path.join(bin, 'psql'), `#!/bin/sh\n[ "$1" = db-url ] && [ "$#" = 5 ] && echo called\nexit ${code}\n`, { mode: 0o755 });
    const [cmd, ...args] = fill(step('sizes').run, { app_dir: '/a', 'pg.bin': bin, 'pg.url': 'db-url' });
    return spawnSync(cmd, args, { encoding: 'utf8' });
  };
  try {
    const bad = go(1), good = go(0);
    assert.equal(bad.status, 0); assert.match(bad.stdout, /^called\n크기 값을 못 넣음/);
    assert.equal(good.status, 0); assert.equal(good.stdout, 'called\n');
  } finally { fs.rmSync(bin, { recursive: true, force: true }); }
});

for (const [name, code] of [
  ['상담봇 파일이 없는 커밋', null],
  ['상담봇이 뜨다 죽음', 'process.exit(1)'],
  ['상담봇이 떠 있다가 죽음', 'require("http").createServer((q, s) => { s.writeHead(200); s.end(); setTimeout(() => process.exit(1), 100); }).listen(PORT, "127.0.0.1")'],
]) test(`${name} → 빈 자리가 404 로 답하고, 끄면 남는 것 0`, async () => {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-ask-')), port = await freePort(), vars = filled(src, port);
  if (code) { fs.mkdirSync(path.join(src, 'apps/careagent-brain/src/web-chat'), { recursive: true }); fs.writeFileSync(path.join(src, 'apps/careagent-brain/src/web-chat/serve.ts'), ''); }
  const [sh, c, script, name0] = fill(step('ask').serve, vars);
  const p = spawn(sh, [c, script, name0, 'node', '-e', (code ?? '').replace('PORT', port)], { detached: true, stdio: 'ignore' });
  try {
    if (code?.includes('200')) assert.ok(await answers(port, 200), '상담봇이 먼저 답한다');
    assert.ok(await answers(port, step('ask').ready.status), '빈 자리가 답한다');
    assert.equal(p.exitCode, null, '단계가 죽지 않아 Wing 도 안 내려간다');
  } finally { process.kill(-p.pid, 'SIGTERM'); fs.rmSync(src, { recursive: true, force: true }); }
  for (let i = 0; ; i++) { try { process.kill(-p.pid, 0); } catch { break; } assert.ok(i < 50, '무리가 남음'); await new Promise((r) => setTimeout(r, 100)); }
  assert.equal(await fetch(`http://127.0.0.1:${port}/`).then(() => 'up', () => 'down'), 'down');
});

// M2-1219-DU — 가짜 직원 폰: Wing 과 같은 문의 한 길로만 열리고, Wing 을 끄면 같이 닫힌다
test('직원 폰의 포트 · 길 · 보이는 주소가 서로 맞는다 · 화면이 없는 커밋이면 그 줄만 빠진다', () => {
  const manifest = readJson('wing/manifest.json'), own = manifest.backends.find((b) => b.name === manifest.front.backend);
  const [wing, phone] = recipe.sidecar.data.show.filter((s) => s.path), route = manifest.front.routes.find((r) => r.standalone);
  assert.equal(String(fill(recipe.env.ask, filled('/s', 5, recipe.ports.staff)).CAREAGENT_STAFF_PHONE_PORT), new URL(route.to).port);
  assert.equal(new URL(route.to).hostname, '127.0.0.1');
  assert.ok(own.proxy_prefixes.includes(route.prefix));
  assert.deepEqual([wing.label, wing.path, wing.needs], ['Wing(가게 화면)', '/id', undefined]);
  assert.deepEqual([phone.label, phone.path, phone.needs], ['가짜 직원 폰', `${route.prefix}/`, '${staff_phone}']);
  const found = (log) => new RegExp(step('ask').capture.staff_phone, 'm').exec(log)?.[1];
  assert.equal(found('x\nSTAFF_PHONE 8384\nWEB_CHAT 8391'), '8384'); assert.equal(found('WEB_CHAT 8391'), undefined);
});

test('직원 폰: 앞단의 길로 묻고 답한다 · 상담봇을 내리면 그 주소도 닫힌다', async () => {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-staff-')), port = await freePort(), staff = await freePort(), vars = filled(src, port, staff);
  fs.mkdirSync(path.join(src, 'apps/careagent-brain/src/web-chat'), { recursive: true }); fs.writeFileSync(path.join(src, 'apps/careagent-brain/src/web-chat/serve.ts'), '');
  const bot = 'const h = require("http"), on = (p, f) => h.createServer(f).listen(p, "127.0.0.1"); on(process.env.CAREAGENT_WEB_CHAT_PORT, (q, r) => { r.statusCode = 404; r.end(); }); on(process.env.CAREAGENT_STAFF_PHONE_PORT, (q, r) => r.end(q.method + " " + q.url))';
  const [sh, c, script, name0] = fill(step('ask').serve, vars);
  const p = spawn(sh, [c, script, name0, 'node', '-e', bot], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, ...fill(recipe.env.ask, vars) } });
  const plan = resolveFront(readJson('wing/manifest.json'), {}), front = createFront({ ...plan, routes: plan.routes.map((r) => (r.standalone ? { ...r, to: `http://127.0.0.1:${staff}` } : r)) });
  await new Promise((r) => front.listen(0, '127.0.0.1', r));
  const ask = (at, o) => fetch(`http://127.0.0.1:${front.address().port}/staff-phone${at}`, o).then(async (r) => [r.status, r.status === 200 ? await r.text() : '']);
  try {
    assert.ok(await answers(staff, 200));
    assert.deepEqual(await ask(''), [200, 'GET /']); assert.deepEqual(await ask('/lines?phone=a'), [200, 'GET /lines?phone=a']); assert.deepEqual(await ask('/send', { method: 'POST', body: '{}' }), [200, 'POST /send']);
    process.kill(-p.pid, 'SIGTERM');
    assert.ok(await answers(staff, 0)); assert.equal((await ask('/'))[0], 502);
  } finally { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 이미 끝남 */ } front.closeAllConnections(); front.close(); fs.rmSync(src, { recursive: true, force: true }); }
});

// M2-1219-GT — 회원 가입 · 로그인은 이 시험 Wing 에서만 켠다. 번호 확인 코드는 가짜 발송기가 메모리에만 둔다.
const envOf = (r, name, vars) => fill(stepEnv(r, r.steps.find((s) => s.name === name)), vars);
test('회원 로그인 스위치는 Wing 화면 서버의 환경에만 들어가고, 값 하나로 꺼진다', () => {
  const vars = { ...filled('/s', 5), 'pg.url': 'x', door: 'https://air.example.ts.net' }, having = (v) => recipe.steps.filter((s) => s.env && 'WING_LOGIN_OPEN' in fill(stepEnv(recipe, s, true), v)).map((s) => s.name);
  assert.equal(envOf(recipe, 'wing', vars).WING_LOGIN_OPEN, 'true');
  assert.deepEqual(having(vars), ['wing'], '굽기 · 상품 서버 · 상담봇에는 안 간다');
  assert.equal(envOf(recipe, 'wing', { ...vars, login_open: 'false' }).WING_LOGIN_OPEN, 'false');
});

test('번호 확인 코드: 가짜 발송기는 상품 서버에만 끼우고, 보이는 주소가 앞단의 길과 맞는다', () => {
  const vars = { ...filled('/s', 5), 'pg.url': 'x', door: 'https://air.example.ts.net' }, fakes = envOf(recipe, 'commerce', vars), manifest = readJson('wing/manifest.json');
  assert.deepEqual(fakes.NODE_OPTIONS.split(' '), ['no-outside.cjs', 'fake-xendit.cjs', 'fake-phone-code.cjs', 'fake-mail.cjs'].map((f) => `--require=/s/apps/wing/e2e/${f}`));
  assert.ok(fakes.PHONE_CODE_SECRET);
  const [door, code] = recipe.sidecar.data.show.filter((s) => s.needs === '${login_on}'), code2 = recipe.sidecar.data.show.find((s) => s.path?.endsWith('/6281200000002')), route = manifest.front.routes.find((r) => code.path.startsWith(`${r.prefix}/`));
  assert.deepEqual([door.label, door.path], ['회원 로그인 켜짐(시험)', '/id/login']);
  assert.equal(route.to, 'backend:commerce');
  assert.ok(manifest.backends.find((b) => b.name === manifest.front.backend).proxy_prefixes.includes(route.prefix));
  for (const c of [code, code2]) assert.equal(`62${c.label.match(/0([\d-]+)/)[1].replaceAll('-', '')}`, c.path.split('/').at(-1), '글에 적힌 번호의 코드가 보인다');
});

test('다른 설계심 앱에는 회원 스위치도 가짜 코드 발송기도 없다', () => {
  const others = fs.readdirSync(APPS).filter((a) => a !== 'wing' && fs.existsSync(path.join(APPS, a, 'boot.json')));
  assert.ok(others.length >= 3, others.join(' '));
  for (const a of others) assert.doesNotMatch(fs.readFileSync(path.join(APPS, a, 'boot.json'), 'utf8'), /WING_LOGIN_OPEN|fake-phone-code|PHONE_CODE_SECRET|fake-mail|MAIL_ON|RESEND_API_KEY/, a);
});

test('켜기 글의 회원 로그인 줄은 로그인 화면이 정말 열릴 때만 나온다', async () => {
  const s = step('login'), said = async (status) => {
    const web = http.createServer((q, r) => { r.writeHead(status, { location: '/id' }); r.end(); });
    await new Promise((r) => web.listen(0, '127.0.0.1', r));
    const [cmd, ...args] = fill(s.run, { 'port.wing': web.address().port }), p = spawn(cmd, args);
    let out = ''; p.stdout.on('data', (d) => { out += d; });
    assert.equal(await new Promise((r) => p.on('close', r)), 0); web.closeAllConnections(); web.close();
    return new RegExp(s.capture.login_on, 'm').exec(out)[1];
  };
  assert.ok(at('wing') < at('login'));
  assert.equal(await said(200), '켜짐(시험)');
  assert.equal(await said(307), UNKNOWN);
});

// R0-1219-JZ — 켤 때 넣는 시험 회원과 주문 한 건. 레시피의 요청을 가짜 상품 서버에 그대로 보낸다(안 되면 어떻게 되는지는 코어 시험 run.test.mjs 가 본다).
const MEMBER_STEPS = ['member', 'member-phone', 'member-2', 'points', 'member-order'];
async function seedMember({ fakes = true } = {}) {
  const hits = [], bodies = {}, all = [], answers = {
    '/auth/customer/emailpass/register': { token: 't0' }, '/store/customers': {}, '/auth/customer/emailpass': { token: 't1' }, '/store/customers/me': { customer: { email: 'x', metadata: { phone_e164: '+6281200000001' } } }, '/auth/verification/request': {}, '/auth/verification/confirm': { phone_linked: true }, '/admin/pos/loyalty/settings': { audit_id: 'a1' },
    '/store/regions': { regions: [{ id: 'eu', currency_code: 'eur' }, { id: 'r', currency_code: 'idr' }] }, '/store/products': { products: [{ variants: [{ id: 'v' }] }] }, '/store/carts': { cart: { id: 'c' } },
    '/store/carts/c/line-items': {}, '/store/carts/c': {}, '/store/pickup/carts/c': {}, '/hooks/payment/xendit': {}, '/store/orders': { orders: [{ custom_display_id: 'PIM-1' }] },
    '/store/shipping-options': { shipping_options: [{ name: 'Pickup · PIM 3', data: { tax_area: 'a' }, service_zone: { fulfillment_set: { location: { id: 's' } } } }] },
    '/store/pickup/availability': { windows: ['10:00-12:00'], days: [{ date: '2030-01-01', available: false }, { date: '2030-01-02', available: true }] },
    '/store/pickup/carts/c/payment': { payment_collection: { payment_sessions: [{ amount: 18000, data: { payment_request_id: 'pr_fake_1' } }] } }, ...(fakes && { '/__e2e/complete-calls': [] }),
  };
  const web = http.createServer(async (q, r) => {
    const { pathname } = new URL(q.url, 'http://x'); let body = ''; for await (const d of q) body += d;
    hits.push(pathname); if (body) { bodies[pathname] ??= JSON.parse(body); all.push({ pathname, body: JSON.parse(body) }); }
    if (fakes && pathname.startsWith('/__e2e/phone-code/')) return r.end(bodies['/auth/verification/request'] ? '012345' : '');
    r.statusCode = pathname in answers ? 200 : 404; r.end(JSON.stringify(answers[pathname] ?? {}));
  });
  await new Promise((r) => web.listen(0, '127.0.0.1', r));
  const vars = { ...filled('/s', 5), token: 'admin', backend: `http://127.0.0.1:${web.address().port}` }; let problem = '';
  try { for (const n of MEMBER_STEPS) await runRequests(step(n).http, { vars, dir: path.join(APPS, 'wing'), fill }); } catch (e) { problem = e.message; }
  web.closeAllConnections(); web.close();
  return { hits, bodies, all, vars, problem };
}

test('시험 회원: 켜기 글의 이메일 · 비밀번호와 확인 코드가 나오는 번호로 가입하고, 가짜 결제로 주문 한 건을 끝낸다', async () => {
  const { hits, bodies, all, vars, problem } = await seedMember();
  assert.equal(problem, ''); assert.equal(vars.member_order, 'PIM-1');
  const show = fill(recipe.sidecar.data.show.filter((s) => s.needs === '${member_on}'), vars);
  assert.deepEqual(show.map((s) => s.label), ['시험 회원 이메일', '시험 회원 비밀번호']);
  for (const at of ['/auth/customer/emailpass/register', '/auth/customer/emailpass']) assert.deepEqual(bodies[at], { email: show[0].value, password: show[1].value });
  assert.match(show[0].value, /@example\.com$/); assert.notEqual(show[1].value, filled('/s', 5).member_password, '켤 때마다 새 비밀번호');
  const seen = recipe.sidecar.data.show.find((s) => s.path?.startsWith('/__e2e/phone-code/')).path;
  assert.equal(`62${bodies['/store/customers'].phone.slice(1)}`, seen.split('/').at(-1)); assert.ok(hits.includes(seen));
  assert.equal(bodies['/store/carts'].region_id, 'r'); assert.equal(bodies['/store/pickup/carts/c'].date, '2030-01-02');
  assert.equal(bodies['/hooks/payment/xendit'].data.request_amount, 18000);
  // M1-1219-IK — 첫 회원만 번호가 확인된다. 코드는 가짜 발송기에서 읽고(앞자리 0 그대로), 포인트는 주문이 끝나기 전에 켠다.
  assert.equal(bodies['/auth/verification/request'].entity_id, `+${seen.split('/').at(-1)}`);
  assert.deepEqual(all.filter((x) => x.pathname === '/auth/verification/confirm').map((x) => x.body.code), ['012345']);
  assert.ok(hits.indexOf('/__e2e/phone-code/6281200000001') < hits.indexOf('/auth/verification/request'), '가짜 발송기인 것을 먼저 본다');
  const two = fill(recipe.sidecar.data.show.filter((s) => s.needs === '${member2_on}'), vars), made = all.filter((x) => x.pathname === '/store/customers').map((x) => x.body.phone);
  assert.deepEqual(made, ['081200000001', '081200000002']);
  assert.deepEqual(all.filter((x) => x.pathname === '/auth/customer/emailpass').at(-1).body, { email: two[0].value, password: two[1].value });
  assert.notEqual(two[0].value, show[0].value); assert.notEqual(two[1].value, show[1].value);
  assert.deepEqual(bodies['/admin/pos/loyalty/settings'].settings, { enabled: true });
  assert.ok(hits.indexOf('/admin/pos/loyalty/settings') < hits.indexOf('/hooks/payment/xendit'));
  assert.ok(!hits.some((h) => /phone-login/.test(h)));
});

test('가짜가 안 끼워진 서버(손님이 쓰는 곳)에는 회원을 만들기 전에 멈춘다', async () => {
  const { hits, problem } = await seedMember({ fakes: false });
  assert.match(problem, /404/); assert.deepEqual(hits, ['/__e2e/complete-calls']);
});

test('시험 회원은 로그인이 열린 것을 본 다음에만 · 안 되어도 켜기는 계속 · 다른 앱에는 없다 · 켜기 글의 다른 줄은 그대로', () => {
  assert.deepEqual(recipe.steps.slice(at('login') + 1).map((s) => s.name), MEMBER_STEPS);
  assert.deepEqual(MEMBER_STEPS.map((n) => [step(n).optional, step(n).only_if]), MEMBER_STEPS.map((n) => [true, n === 'member' ? '${login_on}' : '${member_on}']));
  for (const n of ['member_password', 'member2_password']) assert.ok(recipe.secrets.includes(n));
  for (const s of recipe.steps) assert.ok(!JSON.stringify([s.run, s.serve]).match(/member2?_password/), s.name);
  for (const a of fs.readdirSync(APPS).filter((d) => d !== 'wing' && fs.existsSync(path.join(APPS, d, 'boot.json')))) assert.doesNotMatch(fs.readFileSync(path.join(APPS, a, 'boot.json'), 'utf8'), /emailpass\/register|member2?_/, a);
  assert.deepEqual(recipe.sidecar.data.show.map((s) => s.label), ['Wing(가게 화면)', '가짜 직원 폰', '가짜 메일함', '회원 로그인 켜짐(시험)', '0812-0000-0001 로 해 볼 때 확인 코드(가짜)', '가짜 결제 넘기기 (QR 화면에서 이 주소를 열고 [돈 냈어요])', '상담창 AI', '적은 답', '가게 설정', '관리 화면(폰)', '관리 화면 이메일', '관리 화면 비밀번호', '시험 회원 이메일', '시험 회원 비밀번호', '둘째 시험 회원(번호 확인 전) 이메일', '둘째 시험 회원(번호 확인 전) 비밀번호', '둘째 회원 0812-0000-0002 의 확인 코드(가짜)', '설계심(세 화면을 나란히 보는 개발용)']);
});

// M1-1219-IK
test('가짜 결제 넘기기 줄: 가짜 결제사를 끼운 상품 서버일 때만 나오고, 주소가 가짜 은행 화면이다', async () => {
  const s = step('pay'), config = readJson('wing/fake-pay.json'), manifest = readJson('wing/manifest.json');
  const line = recipe.sidecar.data.show.find((x) => x.needs === '${pay_on}');
  assert.equal(line.path, config.path); assert.ok(manifest.front.routes.some((r) => r.prefix === config.path));
  assert.equal(s.run.at(-1).replace('${backend}', ''), config.only_if.replace('${backend_url}', ''), '글과 화면이 같은 주소로 가린다');
  const said = async (fake) => {
    const core = http.createServer((q, r) => { r.statusCode = fake && q.url === '/__e2e/complete-calls' ? 200 : 404; r.end('[]'); });
    await new Promise((r) => core.listen(0, '127.0.0.1', r));
    const [cmd, ...args] = fill(s.run, { backend: `http://127.0.0.1:${core.address().port}` }), p = spawn(cmd, args);
    let out = ''; p.stdout.on('data', (d) => { out += d; });
    assert.equal(await new Promise((r) => p.on('close', r)), 0); core.closeAllConnections(); core.close();
    return new RegExp(s.capture.pay_on, 'm').exec(out)[1];
  };
  assert.equal(await said(true), '켜짐(시험)'); assert.equal(await said(false), UNKNOWN);
});

// M2-1219-IP — 시험 Wing 의 메일은 가짜 메일함으로만 간다
test('메일은 상품 서버에서만 켜지고, 열쇠는 지어낸 글자고, 밖을 막는 벽과 가짜 메일함이 함께 끼워진다', () => {
  const vars = { ...filled('/s', 5), 'pg.url': 'x', door: 'https://air.example.ts.net' }, mail = envOf(recipe, 'commerce', vars);
  assert.deepEqual(recipe.steps.filter((s) => s.env && 'MAIL_ON' in fill(stepEnv(recipe, s, true), vars)).map((s) => s.name), ['commerce']);
  assert.equal(mail.MAIL_ON, 'true'); assert.equal(mail.RESEND_API_KEY, 'made-up-mail-key-for-sim'); assert.match(mail.MAIL_FROM, /@example\.com$/);
  assert.equal(mail.WING_PUBLIC_URL, 'https://air.example.ts.net/id', '문에서는 /id 아래만 Wing 으로 간다');
  const wall = '--require=/s/apps/wing/e2e/no-outside.cjs', box = '--require=/s/apps/wing/e2e/fake-mail.cjs', on = mail.NODE_OPTIONS.split(' ');
  assert.equal(on[0], wall); assert.ok(on.includes(box));
  for (const s of recipe.steps) { const e = JSON.stringify(s.env ? fill(stepEnv(recipe, s, true), vars) : {}); if (e.includes('RESEND')) assert.ok(e.includes(wall) && e.includes(box), s.name); }
});

test('메일의 단추가 열 주소: 켜는 중인 Wing 의 문 · 기록이 없거나 남의 것 · 옛것이면 앞단의 주소', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-door-')), file = path.join(home, '.hub-runner/sim-up/current.json');
  const s = step('door'), said = (now) => {
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.rmSync(file, { force: true }); if (now) fs.writeFileSync(file, typeof now === 'string' ? now : JSON.stringify(now));
    const [cmd, ...args] = fill(s.run, { ...filled('/s', 5), HOME: home }), p = spawnSync(cmd, args, { encoding: 'utf8' });
    assert.equal(p.status, 0, p.stderr); return new RegExp(s.capture.door, 'm').exec(p.stdout)[1];
  };
  try {
    const now = { app: 'wing', state: 'starting', url: 'https://air.example.ts.net/' };
    assert.equal(said(now), 'https://air.example.ts.net');
    for (const other of [null, '{', { ...now, app: 'talk-to-order' }, { ...now, state: 'up' }, { ...now, url: undefined }]) assert.equal(said(other), 'http://localhost:3');
    assert.ok(at('door') < at('commerce'));
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('가짜 메일함 줄: 메일함이 끼워져 있고 메일도 켜졌을 때만 나오고, 주소가 앞단의 길과 맞는다', async () => {
  const s = step('mail'), line = recipe.sidecar.data.show.find((x) => x.needs === '${mail_on}'), manifest = readJson('wing/manifest.json');
  assert.deepEqual([line.label, line.path], ['가짜 메일함', '/__e2e/mail']);
  assert.equal(manifest.front.routes.find((r) => line.path.startsWith(`${r.prefix}/`)).to, 'backend:commerce');
  const said = async (box, on) => {
    const core = http.createServer((q, r) => { if (q.url === '/__e2e/mail' && box) return r.end('Mail'); if (q.url === '/store/mail' && q.headers['x-publishable-api-key'] === 'pk_x') return r.end(JSON.stringify({ on })); r.statusCode = 404; r.end(); });
    await new Promise((r) => core.listen(0, '127.0.0.1', r));
    const [cmd, ...args] = fill(s.run, { backend: `http://127.0.0.1:${core.address().port}`, pk: 'pk_x' }), p = spawn(cmd, args);
    let out = ''; p.stdout.on('data', (d) => { out += d; });
    assert.equal(await new Promise((r) => p.on('close', r)), 0); core.closeAllConnections(); core.close();
    return new RegExp(s.capture.mail_on, 'm').exec(out)[1];
  };
  assert.deepEqual([await said(true, true), await said(true, false), await said(false, true)], ['켜짐(시험)', UNKNOWN, UNKNOWN]);
});
