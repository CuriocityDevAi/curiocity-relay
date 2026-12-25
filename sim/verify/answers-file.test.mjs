// M2-1219-EF — 관리자 화면에 적은 답의 파일: 사람이 켰을 때만 두 앱이 같은 자리를 받는다.  실행: node --test sim/verify/answers-file.test.mjs
// 진짜 레시피의 그 단계를 진짜 ds.sh · sim-up · run.mjs 로 켠다. 앱 서버 · HOME · 문은 지어낸 것이고, 서버는 받은 값만 적는다.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'answers-'));
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), write = (f, v, mode) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v), { mode }); };
const offs = [];
after(async () => { await Promise.all(offs.map((off) => off())); fs.rmSync(tmp, { recursive: true, force: true }); });
// 백엔드 포트는 짝 포트(+20000)까지 잡으므로 그 아래에서 고른다.
const freePort = async () => { for (;;) { const p = 20000 + Math.floor(Math.random() * 12000); if (await new Promise((r) => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(p, '127.0.0.1', () => s.close(() => r(true))); })) return p; } };
const until = async (f, ms = 60_000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 100))) if (await f()) return true; return false; };

const SERVE = 'apps/careagent-brain/src/serve-admin.ts';
const NEW = 'CAREAGENT_ANSWERS_FILE CAREAGENT_ANSWERS_READONLY';
const APPS = { 'careagent-admin': { step: 'server', port: 'api', status: 401 }, wing: { step: 'ask', port: 'ask', status: 404 } };

/** 진짜 레시피에서 파일 자리를 받는 단계만 남긴 벌. knows = 그 커밋의 서버가 아는 값 이름. */
async function place(id, knows = NEW) {
  const home = fs.mkdtempSync(path.join(tmp, 'h-')), dir = path.join(home, 'apps', id), src = path.join(dir, 'src'), got = path.join(home, 'got.json'), door = await freePort(), web = await freePort();
  const real = path.join(ROOT, 'sim/apps', id), r = read(path.join(real, 'boot.json')), { step, port, status } = APPS[id], s = r.steps.find((x) => x.name === step);
  const ports = Object.fromEntries(await Promise.all(Object.keys(r.ports).map(async (n) => [n, { port: await freePort(), listen: n === port }])));
  const { source: _, ...rest } = r;
  write(path.join(dir, 'boot.json'), { ...rest, need_mb: 1, ports, vars: { src: '${app_dir}/src', sha7: '0000000', 'pg.url': 'x', ...r.vars }, steps: [s] });
  write(path.join(src, SERVE), `// ${knows}`); write(path.join(src, 'apps/careagent-brain/src/web-chat/serve.ts'), '');
  write(path.join(src, 'apps/careagent-brain/node_modules/vite-node/vite-node.mjs'), `import fs from 'node:fs'; import http from 'node:http';
fs.writeFileSync(${JSON.stringify(got)}, JSON.stringify(process.env));
http.createServer((q, a) => { a.statusCode = ${status}; a.end(); }).listen(${ports[port].port}, '127.0.0.1');`);
  write(path.join(dir, 'web.mjs'), "import http from 'node:http'; http.createServer((q, a) => a.end('<p>hi</p>')).listen(process.env.PORT, '127.0.0.1', () => console.log('READY ' + process.env.PORT));");
  write(path.join(dir, 'sim.config.json'), { id, short: read(path.join(real, 'sim.config.json')).short, title: id, apps: [{ id: 'one', label: 'one', externalUrl: '/one', size: { w: 300, h: 300 }, presets: [] }], intercept: [] });
  // 시작 기록의 자리는 진짜 설정의 것을 그대로 쓴다 — 레시피가 적는 자리와 어긋나면 '적은 답' 줄이 안 나온다
  const m = read(path.join(real, 'manifest.json')), boot = m.boot.steps.find((x) => x.recipe), first = Object.values(ports)[0].port;
  write(path.join(dir, 'manifest.json'), {
    contract: 'sim-adapter/3', id, lanes: [], backends: [{ name: 'web', port_default: web, health: { path: '/' }, proxy_prefixes: ['/one'] }, { name: 'boot', port_default: first, proxy_prefixes: [] }],
    boot: { steps: [{ name: 'boot', backend: 'boot', recipe: 'boot.json', ready_signal: 'READY ${port}', ready_timeout_sec: 30, sidecars: boot.sidecars }, { name: 'web', backend: 'web', cmd: `node ${path.join(dir, 'web.mjs')}`, env: { PORT: '${port}' }, ready_signal: 'READY ${port}', ready_timeout_sec: 20 }] },
  });
  const ts = path.join(home, 'ts'), access = path.join(home, 'access.json');
  write(ts, `#!/bin/sh\necho '${JSON.stringify({ Web: { 'air.example.ts.net:443': { Handlers: { '/': { Proxy: `http://127.0.0.1:${door}` } } } } })}'\n`, 0o755);
  write(access, { allowFrom: ['111'] });
  const env = { ...process.env, HOME: home, SIM_UP_HOME: path.join(home, 'up'), SIM_UP_APPS: path.join(home, 'apps'), SIM_UP_PORT: '', SIM_UP_TS_BIN: ts, SIM_UP_TICK_SEC: '0.3', SIM_AO_STATE: path.join(home, 'ao'), SIM_AO_HOME: home, SIM_AO_TAILSCALE: 'off', SIM_CHANNEL: 'off',
    SIM_BOOT_ALWAYS_ON: '1', SIM_BOOT_FREE_MB: '9000', SIM_BOOT_BY_HAND: '1', SIM_DS_ACCESS: access, SIM_DS_NOTIFY: 'off', SIM_DS_APP_SOON: '30' };
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) delete env[k];
  const call = (cmd, args, more) => new Promise((ok) => { const p = spawn(cmd, args, { env: { ...env, ...more } }); let out = ''; for (const x of [p.stdout, p.stderr]) x.on('data', (d) => { out += d; }); p.on('close', (code) => ok({ code, out })); });
  const h = { home, cmd: (more, ...a) => (id === 'wing' ? h.ds(more, id, ...a) : h.up(more, ...a)), up: (more, ...a) => call('node', [path.join(ROOT, 'scripts/sim-up.mjs'), id, ...a], more), ds: (more, ...a) => call('bash', [path.join(ROOT, 'scripts/ds.sh'), ...a], more), got: () => read(got) };
  h.isUp = () => until(() => { try { return read(path.join(env.SIM_UP_HOME, 'current.json')).state === 'up'; } catch { return false; } });
  offs.push(() => h.up({}, 'off'));
  return h;
}
const four = async (jobs) => { const left = [...jobs], bad = []; await Promise.all([1, 2, 3, 4].map(async () => { while (left.length) try { await left.shift()(); } catch (e) { bad.push(e.message); } })); assert.equal(bad.length, 0, bad.join('\n---\n')); };

const HUB = { HUB_RUNNER_HUB: 'm0' }, tg = (id) => ['tg', '--from', '111', `ds ${id} on`];
// cmd = 터미널에 치는 ds <앱> on 이 가는 길(scripts/cmds/cmds.sh): wing 은 ds.sh 로, 다른 앱은 sim-up 으로 바로 간다.
// ds app · 텔레그램은 바로 답하고 뒤에서 뜨므로 켜짐 답 대신 status 로 본다.
const WAYS = [
  ['사람 터미널', 'cmd', {}, () => ['on'], '남음'],
  ['텔레그램', 'ds', {}, tg, '남음'],
  ['걷기', 'up', { SIM_UP_PORT: 'free' }, () => ['on'], '이 켜짐에서는 안 남음(시험으로 켬)'],
  ['CI', 'up', { CI: 'true' }, () => ['on'], '이 켜짐에서는 안 남음(시험으로 켬)'],
  ['허브 ds <앱> on', 'cmd', HUB, () => ['on'], '이 켜짐에서는 안 남음(허브가 켬)'],
  ['허브 ds app on', 'ds', HUB, (id) => ['app', 'on', id], '이 켜짐에서는 안 남음(허브가 켬)'],
  ['허브 텔레그램 길', 'ds', HUB, tg, '이 켜짐에서는 안 남음(허브가 켬)'],
  ['ssh 를 건너온 허브', 'cmd', { SIM_UP_HUB: '1' }, () => ['on'], '이 켜짐에서는 안 남음(허브가 켬)'],
];

test('켜는 길 8가지 × 두 앱: 답 파일과 AI 열쇠의 자리는 사람이 켤 때만 가고, 켜짐 답과 status 가 그렇게 말한다', { timeout: 240_000 }, async () => {
  await four(Object.keys(APPS).flatMap((id) => WAYS.map(([how, by, mark, args, line]) => async () => {
    const h = await place(id), what = `${id} · ${how}`, more = { ...mark };
    if (more.SIM_UP_PORT) more.SIM_UP_PORT = String(await freePort());
    const on = await h[by](more, ...args(id)); assert.equal(on.code, 0, `${what}: ${on.out}`); assert.ok(await h.isUp(), what);
    const got = h.got(), person = line === '남음', said = `\n적은 답: ${line}\n`;
    assert.deepEqual([got.CAREAGENT_ANSWERS_FILE, got.CAREAGENT_ANSWERS_READONLY, got.CAREAGENT_AI_KEY_FILE],
      person ? [path.join(h.home, '.config/curiocity/careagent-answers/answers.json'), id === 'wing' ? '1' : undefined, path.join(h.home, '.config/curiocity/app-keys/careagent-admin')] : [undefined, undefined, undefined], what);
    if (by !== 'ds') assert.ok(`${on.out}\n`.includes(said), `${what} 켜짐 답: ${on.out}`);
    const status = await h.up({}, 'status'); assert.ok(`${status.out}\n`.includes(said), `${what} status: ${status.out}`);
    assert.equal(fs.existsSync(path.join(h.home, '.config')), false, `${what}: 레시피는 폴더를 만들지 않는다`);
    assert.equal((await h.up(more, 'off')).code, 0, what);
  })));
});

test('답 파일을 모르는 옛 커밋이면 사람이 켜도 자리를 빼고 전과 같이 뜬다 · 읽기 전용을 모르면 Wing 은 쓰는 쪽으로 켜지지 않는다', { timeout: 90_000 }, async () => {
  await four([['careagent-admin', ''], ['wing', ''], ['wing', 'CAREAGENT_ANSWERS_FILE']].map(([id, knows]) => async () => {
    const h = await place(id, knows), on = await h.up({}, 'on');
    assert.equal(on.code, 0, on.out); assert.match(on.out, /\n적은 답: 이 켜짐에서는 안 남음\(이 커밋에는 답 파일이 없음\)/);
    const got = h.got(); assert.deepEqual([got.CAREAGENT_ANSWERS_FILE, got.CAREAGENT_ANSWERS_READONLY], [undefined, undefined]); assert.ok(got.CAREAGENT_AI_KEY_FILE);
  }));
});

test('사람이 켠 관리자는 걷지 않는다 — 걷기가 사람의 답을 고칠 수 없다', () => {
  const home = fs.mkdtempSync(path.join(tmp, 'walk-')), app = path.join(ROOT, 'sim/apps/careagent-admin'), r = read(path.join(app, 'boot.json'));
  assert.equal(r.sidecar.data.by_hand, '${by_hand}');
  write(path.join(home, `.hub-runner/sim-boot/careagent-admin-p${r.ports.pages}.json`), { by_hand: true });
  const env = { ...process.env, HOME: home }; delete env.SIM_CARE_PAGES_PORT;
  const w = spawnSync('node', [path.join(ROOT, 'sim/core/walk/run.mjs'), app, '--url', 'http://127.0.0.1:9/', '--out', path.join(home, 'out')], { encoding: 'utf8', env });
  assert.equal(w.status, 2, w.stderr); assert.match(w.stderr, /사람이 켠 설계심이라 걷지 않는다/); assert.equal(fs.existsSync(path.join(home, 'out')), false);
});
