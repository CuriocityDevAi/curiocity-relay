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
  Object.assign(vars, { by_hand: false, login_on: 'x', member_on: 'x', ask_ai: 'x', answers: 'x', staff_phone: 'x', 'pg.url': 'x', 'pg.bin': 'x', new_pk: 'x', sha7: 'x' });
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
  assert.deepEqual([wing.label, wing.path, wing.needs], ['Wing', '/', undefined]);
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
  const vars = { ...filled('/s', 5), 'pg.url': 'x', login_on: 'x' }, having = (v) => recipe.steps.filter((s) => s.env && 'WING_LOGIN_OPEN' in fill(stepEnv(recipe, s, true), v)).map((s) => s.name);
  assert.equal(envOf(recipe, 'wing', vars).WING_LOGIN_OPEN, 'true');
  assert.deepEqual(having(vars), ['wing'], '굽기 · 상품 서버 · 상담봇에는 안 간다');
  assert.equal(envOf(recipe, 'wing', { ...vars, login_open: 'false' }).WING_LOGIN_OPEN, 'false');
});

test('번호 확인 코드: 가짜 발송기는 상품 서버에만 끼우고, 보이는 주소가 앞단의 길과 맞는다', () => {
  const vars = { ...filled('/s', 5), 'pg.url': 'x' }, fakes = envOf(recipe, 'commerce', vars), manifest = readJson('wing/manifest.json');
  assert.deepEqual(fakes.NODE_OPTIONS.split(' '), ['fake-xendit.cjs', 'fake-phone-code.cjs'].map((f) => `--require=/s/apps/wing/e2e/${f}`));
  assert.ok(fakes.PHONE_CODE_SECRET);
  const [door, code] = recipe.sidecar.data.show.filter((s) => s.needs === '${login_on}'), route = manifest.front.routes.find((r) => code.path.startsWith(`${r.prefix}/`));
  assert.deepEqual([door.label, door.path], ['회원 로그인 켜짐(시험)', '/id/login']);
  assert.equal(route.to, 'backend:commerce');
  assert.ok(manifest.backends.find((b) => b.name === manifest.front.backend).proxy_prefixes.includes(route.prefix));
  assert.equal(`62${code.label.match(/0([\d-]+)/)[1].replaceAll('-', '')}`, code.path.split('/').at(-1), '글에 적힌 번호의 코드가 보인다');
});

test('다른 설계심 앱에는 회원 스위치도 가짜 코드 발송기도 없다', () => {
  const others = fs.readdirSync(APPS).filter((a) => a !== 'wing' && fs.existsSync(path.join(APPS, a, 'boot.json')));
  assert.ok(others.length >= 3, others.join(' '));
  for (const a of others) assert.doesNotMatch(fs.readFileSync(path.join(APPS, a, 'boot.json'), 'utf8'), /WING_LOGIN_OPEN|fake-phone-code|PHONE_CODE_SECRET/, a);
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

// R0-1219-JZ — 켤 때 넣는 시험 회원. 가짜 상품 서버에 대고 진짜 스크립트를 돌린다.
/** 시험 회원 단계를 레시피가 주는 명령과 환경 그대로 돌린다. 서버가 받은 부름과 끝난 결과를 준다. */
async function member({ login_on = '켜짐(시험)', fakes = true, paid = true, env = {} } = {}) {
  const hits = [], bodies = {}, answers = {
    '/auth/customer/emailpass/register': { token: 't0' }, '/store/customers': { customer: {} }, '/auth/customer/emailpass': { token: 't1' },
    '/store/regions': { regions: [{ id: 'r', currency_code: 'idr' }] }, '/store/products': { products: [{ variants: [{ id: 'v' }] }] }, '/store/carts': { cart: { id: 'c' } },
    '/store/carts/c/line-items': {}, '/store/carts/c': {}, '/store/pickup/carts/c': {}, '/hooks/payment/xendit': {},
    '/store/shipping-options': { shipping_options: [{ data: { tax_area: 'a' }, service_zone: { fulfillment_set: { type: 'pickup', location: { id: 's' } } } }] },
    '/store/pickup/availability': { windows: ['10:00-12:00'], days: [{ date: '2030-01-01', available: false }, { date: '2030-01-02', available: true }] },
    '/store/pickup/carts/c/payment': { payment_collection: { payment_sessions: [{ amount: 18000, data: { payment_request_id: paid ? 'pr_fake_1' : 'pr-real' } }] } },
    '/store/orders': { orders: [{ custom_display_id: 'PIM-1' }] }, ...(fakes && { '/__e2e/complete-calls': [] }),
  };
  const web = http.createServer(async (q, r) => {
    const { pathname } = new URL(q.url, 'http://x'); let body = ''; for await (const d of q) body += d;
    hits.push(pathname); if (body) bodies[pathname] = JSON.parse(body);
    if (fakes && pathname.startsWith('/__e2e/phone-code/')) return r.end();
    r.statusCode = pathname in answers ? 200 : 404; r.end(JSON.stringify(answers[pathname] ?? {}));
  });
  await new Promise((r) => web.listen(0, '127.0.0.1', r));
  const vars = { ...filled('/s', 5), app_dir: path.join(APPS, 'wing'), login_on, backend: `http://127.0.0.1:${web.address().port}` }, s = step('member');
  const [cmd, ...args] = fill(s.run, vars), p = spawn(cmd, args, { env: { PATH: process.env.PATH, ...fill(stepEnv(recipe, s), vars), ...env } });
  let out = ''; for (const o of [p.stdout, p.stderr]) o.on('data', (d) => { out += d; });
  const code = await new Promise((r) => p.on('close', r)); web.closeAllConnections(); web.close();
  return { code, out, hits, bodies, vars, on: new RegExp(s.capture.member_on, 'm').exec(out)?.[1] };
}

test('시험 회원: 켜기 글의 이메일 · 비밀번호와 확인 코드가 나오는 번호로 가입하고, 가짜 결제로 주문 한 건을 끝낸다', async () => {
  const { code, out, hits, bodies, vars, on } = await member();
  assert.deepEqual([code, on], [0, '됨'], out); assert.match(out, /^시험 주문: PIM-1$/m);
  const show = fill(recipe.sidecar.data.show.filter((s) => s.needs === '${member_on}'), { ...vars, member_on: on });
  assert.deepEqual(show.map((s) => s.label), ['시험 회원 이메일', '시험 회원 비밀번호']);
  assert.deepEqual(bodies['/auth/customer/emailpass'], { email: show[0].value, password: show[1].value });
  assert.match(show[0].value, /@example\.com$/);
  const code_at = recipe.sidecar.data.show.find((s) => s.path?.startsWith('/__e2e/phone-code/')).path;
  assert.equal(`62${bodies['/store/customers'].phone.slice(1)}`, code_at.split('/').at(-1));
  assert.equal(bodies['/store/pickup/carts/c'].date, '2030-01-02');
  assert.ok(!hits.some((h) => /verification|phone-login/.test(h)), '메일 · 코드를 보내는 길은 안 부른다');
  assert.ok(!out.includes(show[1].value), '비밀번호는 기록에 안 남는다');
});

test('시험 회원 비밀번호는 켤 때마다 새로 만들고, 명령 줄에는 안 적는다', () => {
  assert.ok(recipe.secrets.includes('member_password'));
  const a = filled('/s', 5), b = filled('/s', 5); assert.notEqual(a.member_password, b.member_password);
  for (const s of recipe.steps) assert.ok(!JSON.stringify(s.run ?? s.serve ?? '').includes('member_password'), s.name);
});

for (const [name, how, sent] of [
  ['회원 로그인이 안 켜짐', { login_on: UNKNOWN }, []],
  ['이 컴퓨터가 아닌 서버', { env: { MEMBER_BACKEND: 'http://shop.invalid' } }, []],
  ['example.com 이 아닌 이메일', { env: { MEMBER_EMAIL: 'someone@shop.invalid' } }, []],
  ['가짜 결제 · 가짜 코드가 안 끼워진 서버(손님이 쓰는 곳)', { fakes: false }, ['/__e2e/complete-calls']],
]) test(`${name} → 회원을 만들지 않고, 켜기는 멈추지 않고, 그 줄만 빠진다`, async () => {
  const { code, hits, on } = await member(how);
  assert.deepEqual([code, on, hits], [0, UNKNOWN, sent]);
});

test('가짜 결제의 QR 이 아니면 결제 알림을 안 보낸다 · 회원 줄은 그대로 나온다', async () => {
  const { code, out, hits, on } = await member({ paid: false });
  assert.deepEqual([code, on], [0, '됨']); assert.match(out, new RegExp(`^시험 주문: ${UNKNOWN}$`, 'm')); assert.ok(!hits.includes('/hooks/payment/xendit'));
});

test('시험 회원은 로그인 화면을 본 다음에, 이 시험 Wing 에서만 만든다 · 다른 켜기 글 줄의 차례는 그대로', () => {
  assert.ok(at('login') < at('member')); assert.equal(recipe.env.member.MEMBER_LOGIN, '${login_on}');
  for (const a of fs.readdirSync(APPS).filter((d) => d !== 'wing' && fs.existsSync(path.join(APPS, d, 'boot.json')))) assert.doesNotMatch(fs.readFileSync(path.join(APPS, a, 'boot.json'), 'utf8'), /member\.mjs|MEMBER_/, a);
  assert.deepEqual(recipe.sidecar.data.show.map((s) => s.label), ['Wing', '가짜 직원 폰', '회원 로그인 켜짐(시험)', '0812-0000-0001 로 해 볼 때 확인 코드(가짜)', '상담창 AI', '적은 답', '관리 화면 이메일', '관리 화면 비밀번호', '시험 회원 이메일', '시험 회원 비밀번호']);
});
