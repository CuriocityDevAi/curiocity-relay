// M0-1219-BX: 텔레그램 ds <앱> on|off|status — 해석 · 허용 · 열쇠 거절 · 바로 답하고 다 뜨면 문자 1통.
//   실행: node --test scripts/__tests__/ds-app-tg.test.mjs
//   임시 HOME · 문자는 파일로만(SIM_DS_NOTIFY=off) · 가짜 sim-up, 끝의 하나만 진짜 sim-up + 지어낸 앱(빈 포트 · 채널 꺼짐). 상시 설계심 · 봇 무접촉.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { appReply, parseCommand } from '../ds-core.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DS = path.join(SCRIPTS, 'ds.sh'), CMDS = path.join(SCRIPTS, 'cmds/cmds.sh');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-app-tg-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
const until = async (f, ms = 20_000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 50))) if (await f()) return true; return false; };

// 가짜 sim-up: 켜기는 go 파일이 생길 때까지 "켜는 중" · off 가 오면 끝난다. 부른 기록은 calls 에.
const FAKE = `import fs from 'node:fs'; import path from 'node:path';
const d = process.env.FAKE_DIR, f = (n) => path.join(d, n), has = (n) => fs.existsSync(f(n)), a = process.argv.slice(2);
fs.appendFileSync(f('calls'), JSON.stringify({ a, hub: process.env.HUB_RUNNER_HUB ?? null, procs: process.env.HUB_RUNNER_SIM_PROCS_DIR ?? null, by: process.env.SIM_UP_HUB || null }) + '\\n');
const [app, act] = a.length > 1 ? a : [null, a[0]], wait = (ms) => new Promise((r) => setTimeout(r, ms));
const URL = 'https://air.example.ts.net/', LOGIN = '\\n관리 화면 이메일: a@b\\n관리 화면 비밀번호: MARKER-PW';
if (act === 'status') console.log(has('up') ? '앱 켜짐 · 3분째 · ' + URL + '\\n마지막 사용 10:00 · 이대로 안 쓰면' + LOGIN : '꺼짐\\n켤 수 있는 앱: ds toy on');
else if (act === 'off') { if (has('booting') || has('up')) { fs.writeFileSync(f('stop'), ''); fs.rmSync(f('up'), { force: true }); console.log('꺼짐 · 1분 동안 떠 있었음'); } else console.log('이미 꺼져 있음'); }
else if (has('busy')) { console.log('✗ 지금 상시 설계심 (포트 1) 이 켜져 있어요 — 먼저 끄세요: ds off'); process.exitCode = 5; }
else if (has('up')) console.log('이미 켜져 있음 · 3분째 · ' + URL + '\\n지금부터 다시' + LOGIN);
else {
  if (has('slow')) await wait(2500);
  console.log('레시피 확인됨\\n켜는 중… (몇 분)'); fs.rmSync(f('stop'), { force: true }); fs.writeFileSync(f('booting'), '');
  while (!has('go') && !has('stop') && !has('fail')) await wait(50);
  fs.rmSync(f('booting'), { force: true });
  if (has('stop')) { console.log('✗ 못 켰음 · 끄라는 말을 받음\\n기록: /x'); process.exitCode = 1; }
  else if (has('fail')) { console.log('✗ 못 켰음 · 화면이 답하지 않음\\n기록: /x\\nstack'); process.exitCode = 1; }
  else { fs.writeFileSync(f('up'), ''); console.log('떴음 · ' + URL + '\\n걸린 시간 3분' + LOGIN); }
}`;
function rig(more = {}) {
  const dir = fs.mkdtempSync(path.join(tmp, 'r-')), home = path.join(dir, 'home'), ao = path.join(dir, 'ao'), up = path.join(dir, 'up.mjs'), access = path.join(dir, 'access.json');
  fs.mkdirSync(home); fs.mkdirSync(ao); fs.writeFileSync(up, FAKE); fs.writeFileSync(access, JSON.stringify({ allowFrom: ['111'] }));
  const env = { ...process.env, HOME: home, SIM_AO_STATE: ao, SIM_AO_HOME: dir, SIM_DS_ACCESS: access, CMDS_ACCESS: access, SIM_DS_NOTIFY: 'off', SIM_DS_UP: up, FAKE_DIR: dir, ...more };
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) if (!(k in more)) delete env[k]; // 허브 안에서 돌려도 같은 결과
  // 파이프가 닫힐 때까지 기다린다 = 뒤에서 기다리는 쪽이 봇의 명령을 붙잡고 있으면 여기서 드러난다
  const run = (...args) => new Promise((r) => { const p = spawn('bash', args, { env }); let out = '', err = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; }); p.on('close', (code) => r({ code, out, err })); });
  const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  return { dir, ao, env, run, tg: (text, from = '111') => run(DS, 'tg', '--from', from, text), cmds: (text) => run(CMDS, 'tg', '--from', '111', text),
    set: (n) => fs.writeFileSync(path.join(dir, n), ''), calls: () => read(path.join(dir, 'calls')).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)),
    sent: () => read(path.join(ao, 'ds/notify.log')).split('\n---\n').filter(Boolean),
    waits: () => { try { return fs.readdirSync(path.join(ao, 'ds')).filter((n) => n.endsWith('.wait')); } catch { return []; } } };
}

test('해석: ds <앱> on|off|status · 열쇠는 이름도 값도 안 넘김 · 이상한 이름과 셸 문자는 안내', () => {
  for (const [t, want] of [['ds toy on', 'app-on toy'], [' DS  Toy OFF. ', 'app-off toy'], ['/ds a-1 status', 'app-status a-1'], ['ds app status', 'app-status'],
    ['ds toy key', 'app-key'], ['ds toy key sk-MARKER', 'app-key'], ['ds toy key off', 'app-key'], ['ds app key', 'app-key']]) assert.equal(parseCommand(t), want, t);
  for (const t of ['ds toy', 'ds toy; rm on', 'ds toy on; rm -rf /', 'ds $(id) on', 'ds `id` on', 'ds ../x on', 'ds -x on', 'ds toy on 8443', 'ds app on', 'ds on off', 'ds watch on', 'ds 가게 on']) assert.equal(parseCommand(t), 'help', t);
});

test('답 고르기: 비밀번호 줄은 빼고 · 실패는 한 줄 · 이름은 폰에서 칠 수 있는 것으로', () => {
  const up = appReply('레시피\n떴음 · https://a.ts.net/\n걸린 시간 3분 · 끄기: ds one-app off\n관리 화면 비밀번호: PW', { 'one-app': 'one' });
  assert.doesNotMatch(up, /PW|레시피/); assert.match(up, /^떴음 · https:\/\/a\.ts\.net\/\n.*ds one off\n관리 화면 로그인 값은 터미널에서만/);
  assert.doesNotMatch(appReply('⚠ 앱 이 켜져 있어야 하는데 응답이 없음 · 끄고\n마지막\n비밀번호: PW'), /PW/);
  assert.equal(appReply('켜는 중…\n✗ 못 켰음 · 까닭\n기록: /x\nstack'), '✗ 못 켰음 · 까닭');
  assert.equal(appReply('✗ 문이 안 열렸어요:\n  여는 명령: x\n  닫는 명령: y'), '✗ 문이 안 열렸어요: 여는 명령: x');
  assert.equal(appReply("✗ 'x' 이라는 앱이 없어요. 켤 수 있는 앱: one-app · toy", { 'one-app': 'one' }), "✗ 'x' 이라는 앱이 없어요. 켤 수 있는 앱: one · toy");
});

test('켜기: 바로 "켜는 중" → 다 뜨면 주소와 문자 1통 · 상태 · 끄기 · 비밀번호는 어디에도 안 보냄 · 허브 표시는 안 물려줌', async () => {
  const r = rig({ HUB_RUNNER_HUB: 'm0', HUB_RUNNER_SIM_PROCS_DIR: '/x' });
  const o = await r.tg('ds toy on');
  assert.equal(o.code, 0, o.err); assert.match(o.out, /^켜는 중… 다 뜨면 주소를/); assert.deepEqual(r.sent(), []);
  r.set('go'); assert.ok(await until(() => r.sent().length));
  assert.match(r.sent()[0], /^떴음 · https:\/\/air\.example\.ts\.net\//);
  const again = await r.tg('ds toy on'), st = await r.tg('ds toy status');
  assert.match(again.out, /^이미 켜져 있음 · /); assert.match(st.out, /^앱 켜짐 · /);
  assert.match((await r.tg('ds toy off')).out, /^꺼짐 · /);
  assert.ok(await until(() => !r.waits().length)); assert.equal(r.sent().length, 1);
  assert.doesNotMatch([o.out, again.out, st.out, ...r.sent()].join('\n'), /MARKER-PW/);
  for (const c of r.calls()) { assert.equal(c.hub, null); assert.equal(c.procs, null); assert.equal(c.by, '1'); }
});

// R0-1219-FG
test('허브가 켜는 중인 것에 사람이 켜 달라고 하면 그만두게 하고 사람 것으로 새로 켠다', async () => {
  const r = rig({ HUB_RUNNER_HUB: 'm0' });
  assert.match((await r.tg('ds toy on')).out, /^켜는 중/);
  assert.match((await r.tg('ds toy on')).out, /^이미 켜는 중/); // 허브끼리는 얹힌다
  delete r.env.HUB_RUNNER_HUB;
  const o = r.tg('ds toy on');
  assert.ok(await until(() => r.calls().some((c) => c.a[1] === 'on' && !c.by)));
  r.set('go'); assert.match((await o).out, /^(켜는 중|떴음)/);
  assert.ok(await until(() => !r.waits().length));
  assert.deepEqual(r.calls().filter((c) => c.a[1] === 'on').map((c) => c.by), ['1', null]);
});

test('텔레그램 답에 여는 주소 줄은 나가고 로그인 값은 안 나간다 (M2-1219-DU)', () => {
  const on = '떴음 · https://a.ts.net/\n걸린 시간 3분\nWing: https://a.ts.net/\n가짜 직원 폰: https://a.ts.net/staff-phone/', login = '관리 화면 로그인 값은 터미널에서만 보여요.';
  assert.equal(appReply(`${on}\n상담창 AI: 가짜 (x)\n이메일: a@example.com\n비밀번호: PW`), `${on}\n${login}`);
  assert.doesNotMatch(appReply(`${on}\n값: https://me:PW@a.ts.net/`), /PW/);
});

test('텔레그램 답에 "허브가 켬 · 가짜 AI" 한 줄 · 비밀번호는 그대로 뺀다', () => {
  assert.equal(appReply('앱 켜짐 · 3분째 · https://a.ts.net/\n마지막 사용 10:00\n허브가 켬 · 가짜 AI\n비밀번호: PW'), '앱 켜짐 · 3분째 · https://a.ts.net/\n마지막 사용 10:00\n허브가 켬 · 가짜 AI\n관리 화면 로그인 값은 터미널에서만 보여요.');
  assert.equal(appReply('떴음 · https://a.ts.net/\n걸린 시간 3분\n허브가 켬 · 가짜 AI'), '떴음 · https://a.ts.net/\n걸린 시간 3분\n허브가 켬 · 가짜 AI');
});

test('연달아 두 번 켜기 = 한 번만 기다리고 문자도 1통 · 죽은 자리는 새로 잡는다', async () => {
  const r = rig();
  fs.mkdirSync(path.join(r.ao, 'ds/app-toy.wait'), { recursive: true }); fs.writeFileSync(path.join(r.ao, 'ds/app-toy.wait/pid'), String(process.pid)); // 남의 번호
  assert.match((await r.tg('ds toy on')).out, /^켜는 중/);
  assert.match((await r.tg('ds toy on')).out, /^이미 켜는 중/);
  r.set('go'); assert.ok(await until(() => r.sent().length && !r.waits().length));
  assert.equal(r.sent().length, 1); assert.equal(r.calls().filter((c) => c.a[1] === 'on').length, 1);
});

test('켜는 도중 끄기: 꺼짐 한 번만 답하고 실패 문자는 없음 · 시작 직후라 기록이 없어도 끝까지 끈다', async () => {
  for (const slow of [false, true]) {
    const r = rig(slow ? { SIM_DS_APP_SOON: '1' } : {}); if (slow) r.set('slow');
    assert.match((await r.tg('ds toy on')).out, /^켜는 중/);
    assert.match((await r.tg('ds toy off')).out, /^꺼짐 · /, `slow=${slow}`);
    assert.ok(await until(() => !r.waits().length)); assert.deepEqual(r.sent(), []);
  }
});

test('켜다 실패 = 까닭 한 줄 문자 · 다른 것이 켜져 있으면 바로 까닭을 답하고 문자 없음', async () => {
  const r = rig(); await r.tg('ds toy on'); r.set('fail');
  assert.ok(await until(() => r.sent().length)); assert.equal(r.sent()[0], '✗ 못 켰음 · 화면이 답하지 않음');
  const b = rig(); b.set('busy'); const o = await b.tg('ds toy on');
  assert.equal(o.code, 5); assert.match(o.out, /^✗ 지금 상시 설계심 .*먼저 끄세요: ds off\n$/);
  assert.ok(await until(() => !b.waits().length)); assert.deepEqual(b.sent(), []);
});

test('열쇠 · 허용 밖 · 셸 문자: sim-up 을 부르지 않는다 (ds.sh · cmds.sh 둘 다)', async () => {
  const r = rig();
  for (const go of [r.tg, r.cmds]) for (const t of ['ds toy key', 'ds toy key sk-MARKER', 'ds toy key off']) {
    const o = await go(t); assert.match(o.out, /^열쇠는 터미널에서만[^\n]*\n$/, t); assert.doesNotMatch(o.out, /marker/i); assert.notEqual(o.code, 0);
  }
  const no = await r.tg('ds toy on', '222'); assert.equal(no.code, 5); assert.equal(no.out, '');
  for (const go of [r.tg, r.cmds]) for (const t of [`ds toy; touch ${r.dir}/pwn on`, `ds $(touch ${r.dir}/pwn) on`, 'ds ../x on', 'ds toy on 8443']) await go(t);
  assert.ok(!fs.existsSync(path.join(r.dir, 'pwn'))); assert.deepEqual(r.calls(), []);
  assert.match((await r.tg('ds help')).out, /다른 앱: ds <앱> on .*열쇠는 터미널에서만/s);
});

test('cmds.sh 텔레그램도 같은 길', async () => {
  const r = rig(); assert.match((await r.cmds('ds toy on')).out, /^켜는 중/); r.set('go');
  assert.ok(await until(() => r.sent().length)); assert.match((await r.cmds('ds app status')).out, /^앱 켜짐/);
  assert.deepEqual(r.calls().at(-1).a, ['status']);
});

test('진짜 sim-up + 지어낸 앱: 켜기 → 문자 → 상태 → 끄기 · 없는 앱은 까닭', async () => {
  const free = async () => { for (;;) { const p = 20000 + Math.floor(Math.random() * 12000); if (await new Promise((r) => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(p, '127.0.0.1', () => s.close(() => r(true))); })) return p; } };
  const apps = fs.mkdtempSync(path.join(tmp, 'apps-')), at = path.join(apps, 'made-up'), port = await free();
  fs.mkdirSync(at);
  fs.writeFileSync(path.join(at, 'server.mjs'), "import http from 'node:http'; http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/html' }); s.end('<p>hi</p>'); }).listen(process.env.PORT, '127.0.0.1', () => console.log('READY ' + process.env.PORT));");
  fs.writeFileSync(path.join(at, 'sim.config.json'), JSON.stringify({ id: 'made-up', short: 'made', title: '지어낸 앱', apps: ['one', 'two', 'three'].map((l) => ({ id: l, label: l, externalUrl: `/${l}`, size: { w: 300, h: 300 }, presets: [] })), intercept: [] }));
  fs.writeFileSync(path.join(at, 'manifest.json'), JSON.stringify({ contract: 'sim-adapter/3', id: 'made-up', lanes: [], backends: [{ name: 'web', port_default: await free(), health: { path: '/health' }, proxy_prefixes: ['/one', '/two', '/three'] }],
    boot: { steps: [{ name: 'web', backend: 'web', cmd: `node ${path.join(at, 'server.mjs')}`, env: { PORT: '${port}' }, ready_signal: 'READY ${port}', ready_timeout_sec: 20 }] } }));
  const r = rig({ SIM_DS_UP: path.join(SCRIPTS, 'sim-up.mjs'), SIM_UP_APPS: apps, SIM_UP_HOME: path.join(tmp, 'up'), SIM_UP_PORT: String(port), SIM_BOOT_ALWAYS_ON: '', SIM_CHANNEL: 'off', SIM_UP_TICK_SEC: '0.3' });
  try {
    assert.match((await r.tg('ds nope on')).out, /^✗ 'nope' 이라는 앱이 없어요\. 켤 수 있는 앱: made\n$/);
    // 상시 설계심이 켜는 중이라는 기록만 있어도 멈춘다
    fs.writeFileSync(path.join(r.ao, 'ds/want'), 'on 1 1 unknown kyu\n');
    assert.match((await r.tg('ds made on')).out, /^✗ 지금 상시 설계심 .*먼저 끄세요: ds off\n$/);
    fs.rmSync(path.join(r.ao, 'ds/want'));
    assert.match((await r.tg('ds made on')).out, /^켜는 중/);
    assert.ok(await until(() => r.sent().length, 40_000)); assert.match(r.sent()[0], new RegExp(`^떴음 · http://127\\.0\\.0\\.1:${port}/`));
    assert.match(r.sent()[0], /끄기: ds made off/);
    assert.match((await r.tg('ds made status')).out, /^지어낸 앱 켜짐 · /);
    assert.match((await r.tg('ds made off')).out, /^꺼짐 · .*남은 프로세스 0 · 남은 포트 0/);
  } finally { spawnSync('bash', [DS, 'app', 'off', 'made'], { env: r.env }); }
});
