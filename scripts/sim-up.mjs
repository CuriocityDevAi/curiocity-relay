#!/usr/bin/env node
// scripts/sim-up.mjs — R0-1219-AV: 어댑터 이름을 받아 그 앱의 설계심 한 벌을 켜고 끈다. 앱을 모른다 — 띄우는 법은 전부 sim/apps/<이름>/ 의 설정에 있다.
//
//   node scripts/sim-up.mjs <이름> on [문 번호]   켜고 주소가 답할 때까지 기다린다 (켜져 있으면 사용 시각만 새로)
//   node scripts/sim-up.mjs <이름> off            다 내린다 (말풍선 · 사진 폴더는 남는다)
//   node scripts/sim-up.mjs <이름> status         켜짐/꺼짐 · 주소 · 마지막 사용 · 자동으로 꺼질 때
//   <이름> = sim/apps/ 의 폴더 이름, 또는 그 sim.config.json 의 short(짧은 이름)
//   node scripts/sim-up.mjs status                지금 켜져 있는 앱과 켤 수 있는 앱
//
// 한 컴퓨터에 한 벌만 켠다(메모리). 상시 설계심이나 다른 앱이 켜져 있으면 무엇인지 말하고 멈춘다.
// 문 = Tailscale 이 이미 열어 둔 https 주소. 기본은 443 — 상시 설계심이 꺼져 있는 동안 그 문이 보는 포트에 선다. 이 파일은 문을 읽기만 하고 열거나 바꾸지 않는다.
// 시험용: SIM_UP_HOME · SIM_UP_PORT(문 없이 이 포트 · 로컬 주소) · SIM_UP_IDLE_SEC · SIM_UP_TICK_SEC · SIM_UP_WAIT · SIM_UP_APPS(어댑터 폴더들) · SIM_UP_TS_BIN
//        SIM_CHANNEL=off(채널에 안 씀) · SIM_AO_STATE · SIM_AO_HOME · SIM_BOOT_ALWAYS_ON(상시 자리 포트들)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadAdapterManifest } from '../sim/core/replay/adapter-manifest.mjs';
import { ALWAYS_ON, listeners } from '../sim/core/replay/ports.mjs';
import { lastInboxWrite } from './ds-core.mjs';

const SELF = fileURLToPath(import.meta.url), ROOT = path.resolve(path.dirname(SELF), '..');
const E = process.env, HOME = os.homedir();
const UP = E.SIM_UP_HOME ?? path.join(HOME, '.hub-runner/sim-up');
const APPS = E.SIM_UP_APPS ?? path.join(ROOT, 'sim/apps');
const AO_STATE = E.SIM_AO_STATE ?? path.join(HOME, '.hub-runner/sim-always-on');
const AO_CHANNEL = path.join(E.SIM_AO_HOME ?? path.join(HOME, 'curiocity-live/sim-always-on'), 'channel');
const NOW = path.join(UP, 'current.json'), TOUCHED = path.join(UP, 'touched');
const IDLE = Number(E.SIM_UP_IDLE_SEC ?? 3600), TICK = Number(E.SIM_UP_TICK_SEC ?? 30), WAIT = Number(E.SIM_UP_WAIT ?? 570);
const OWN_PORT = 8390; // 문을 따로 열 때 그 문이 볼 자리 (상시 자리 8093~8098 밖)
const REPEAT = 120;    // 초. 같은 요청이 이보다 자주 오면 사람이 아니라 화면이 저절로 보내는 것으로 본다

class Stop extends Error { constructor(message, code = 1) { super(message); this.code = code; } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sec = () => Math.floor(Date.now() / 1000);
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const writeJson = (f, v) => { fs.writeFileSync(`${f}.${process.pid}`, JSON.stringify(v, null, 2)); fs.renameSync(`${f}.${process.pid}`, f); };
const tail = (f, n = 15) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').slice(-n).join('\n'); } catch { return ''; } };
export const span = (s) => (s < 60 ? `${s}초` : s < 3600 ? `${Math.floor(s / 60)}분` : `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`);
const clock = (s) => new Date(s * 1000).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });

// ── 프로세스: 번호와 태어난 때가 둘 다 맞아야 우리 것이다(번호는 남에게 다시 쓰인다) ──
const born = (pid) => { try { return execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8', env: { ...E, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'ignore'] }).trim().replace(/\s+/g, ' '); } catch { return ''; } };
const ours = (p) => Boolean(p?.pid && p.born) && born(p.pid) === p.born;
const signal = (pid, sig) => { try { process.kill(-pid, sig); } catch { /* 이미 끝남 */ } };

// ── 어댑터 ──
/** 이 명령으로 켤 수 있는 앱들. 화면을 먼저 구워 넣어야 하는 앱(dist_env)은 아직 아니다. */
export function startable(dir = APPS) {
  return fs.readdirSync(dir).filter((id) => {
    const config = readJson(path.join(dir, id, 'sim.config.json')), manifest = readJson(path.join(dir, id, 'manifest.json'));
    return config && manifest?.boot?.steps?.length && !needsBake(config);
  }).sort();
}
const needsBake = (config) => Object.values(config.build_sources ?? {}).some((s) => s.dist_env);
/** 짧은 이름(sim.config.json 의 short) → 폴더 이름. 폴더 이름이 먼저다. */
export function fullName(name, dir = APPS) {
  if (fs.existsSync(path.join(dir, name))) return name;
  return fs.readdirSync(dir).find((id) => readJson(path.join(dir, id, 'sim.config.json'))?.short === name) ?? name;
}
function findApp(id) {
  const dir = path.join(APPS, id), can = `켤 수 있는 앱: ${startable().join(' · ')}`;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !fs.existsSync(path.join(dir, 'sim.config.json'))) throw new Stop(`'${id}' 이라는 앱이 없어요. ${can}`, 2);
  const config = readJson(path.join(dir, 'sim.config.json'));
  if (!config) throw new Stop(`${id} 의 설정을 못 읽었어요 (sim.config.json)`, 2);
  if (!startable().includes(id)) throw new Stop(`${id} 은 아직 이 명령으로 못 켜요. ${can}`, 2);
  return { id, dir, config, title: config.title ?? id };
}

// ── 문 (Tailscale 의 지금 설정을 읽기만 한다) ──
/** `tailscale serve status --json` 에서 그 번호의 문 → { url, port } · 없으면 null. 인터넷에 열린 문(funnel)이면 쓰지 않는다. */
export function doorOf(status, number) {
  for (const [host, web] of Object.entries(status?.Web ?? {})) {
    if (!host.endsWith(`:${number}`)) continue;
    const to = /^http:\/\/(?:127\.0\.0\.1|localhost):(\d+)\/?$/.exec(web.Handlers?.['/']?.Proxy ?? '');
    if (!to) return null;
    if (status.AllowFunnel?.[host]) throw new Stop(`${number} 문이 인터넷에 열려 있어 쓰지 않아요 (사내망에만 열린 문이어야 해요)`);
    return { url: `https://${number === 443 ? host.replace(/:443$/, '') : host}/`, port: Number(to[1]) };
  }
  return null;
}
export const doorClosed = (number) => [
  '문이 아직 안 열렸어요 — 이 명령을 Kyu 가 허락하면 열려요:',
  `  여는 명령: tailscale serve --bg --https=${number} http://127.0.0.1:${OWN_PORT}`,
  `  닫는 명령: tailscale serve --https=${number} off`,
  '  열면: 사내망(Tailscale)에 들어온 기기만 볼 수 있어요. 인터넷에는 안 열려요.',
].join('\n');
function pickDoor(number) {
  if (E.SIM_UP_PORT) return { url: `http://127.0.0.1:${E.SIM_UP_PORT}/`, port: Number(E.SIM_UP_PORT) };
  const bin = E.SIM_UP_TS_BIN ?? ['/opt/homebrew/bin/tailscale', '/usr/local/bin/tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale'].find((f) => fs.existsSync(f)) ?? 'tailscale';
  const r = spawnSync(bin, ['serve', 'status', '--json'], { encoding: 'utf8', timeout: 15_000 });
  if (r.status !== 0) throw new Stop(`Tailscale 의 문을 읽지 못했어요: ${(r.stderr || r.error?.message || '').trim().split('\n')[0]}`);
  let status; try { status = JSON.parse(r.stdout || '{}'); } catch { throw new Stop('Tailscale 의 답을 읽지 못했어요'); }
  const door = doorOf(status, number);
  if (!door) throw new Stop(doorClosed(number), 7);
  return door;
}

// ── 무엇이 켜져 있나 ──
const alwaysOnPorts = () => E.SIM_BOOT_ALWAYS_ON?.split(' ').filter(Boolean).map(Number) ?? ALWAYS_ON;
/** 상시 설계심이 켜져 있거나 켜는 중이면 한 줄로. 켜는 중에는 포트가 아직 없으므로 켜 달라는 기록도 본다. */
function alwaysOn(mine = []) {
  const ports = alwaysOnPorts().filter((p) => !mine.includes(p) && listeners(p).length);
  if (ports.length) return `상시 설계심 (포트 ${ports.join(' · ')})`;
  let want = [];
  try { want = fs.readFileSync(path.join(AO_STATE, 'ds/want'), 'utf8').trim().split(/\s+/); } catch { return null; }
  if (want[0] !== 'on') return null;
  const boot = spawnSync('/usr/sbin/sysctl', ['-n', 'kern.bootsessionuuid'], { encoding: 'utf8' }).stdout?.trim();
  return boot && want[3] !== 'unknown' && want[3] !== boot ? null : '상시 설계심 (켜는 중)';
}
/** 지금 켜져 있는 것. 주인이 죽은 기록이면 남긴 프로세스까지 치우고 null. */
async function current() {
  const c = readJson(NOW);
  if (!c) return null;
  if (ours(c)) return c;
  const left = (c.procs ?? []).filter(ours).reverse();
  for (const p of left) signal(p.pid, 'SIGTERM');
  for (let i = 0; i < 300 && left.some(ours); i++) await sleep(150);
  for (const p of left.filter(ours)) signal(p.pid, 'SIGKILL');
  if (readJson(NOW)?.pid === c.pid) fs.rmSync(NOW, { force: true });
  return null;
}

// ── 마지막 사용 ──
/** 관찰 기록에서 사람이 쓴 마지막 시각(초). 화면을 열어만 둬도 되풀이되는 요청은 세지 않는다. seen 은 부를 때마다 이어 쓴다. */
export function lastUseIn(lines, seen) {
  let last = 0;
  for (const l of lines) {
    let r; try { r = JSON.parse(l); } catch { continue; }
    const at = Math.floor(Date.parse(r.at) / 1000), key = `${r.method} ${String(r.path).split('?')[0]}`;
    if (!at) continue;
    if (!(at - (seen.get(key) ?? 0) <= REPEAT)) last = Math.max(last, at);
    seen.set(key, at);
  }
  return last;
}
function watchUse(inbox) {
  const file = path.join(inbox, 'observer/http-proxy.jsonl'), seen = new Map();
  let offset = 0, last = 0;
  try { offset = fs.statSync(file).size; } catch { /* 아직 없음 */ }
  return () => {
    try {
      const size = fs.statSync(file).size, buf = Buffer.alloc(Math.max(0, size - offset)), fd = fs.openSync(file, 'r');
      try { fs.readSync(fd, buf, 0, buf.length, offset); } finally { fs.closeSync(fd); }
      const end = buf.lastIndexOf(10) + 1;
      offset += end;
      last = Math.max(last, lastUseIn(buf.subarray(0, end).toString('utf8').split('\n').filter(Boolean), seen));
    } catch { /* 아직 기록이 없음 */ }
    return Math.max(last, lastInboxWrite(inbox));
  };
}
const touched = () => { try { return Math.floor(fs.statSync(TOUCHED).mtimeMs / 1000); } catch { return 0; } };
const lastUse = (c) => Math.max(c.since, c.up_at ?? 0, c.last_use ?? 0, touched());

// ── 지키는 프로세스: 띄우고 · 떠 있는 동안 지켜보고 · 어떻게 끝나든 다 내린다 ──
async function keep(id, port, url) {
  const { bootBackends, holdPort } = await import('../sim/core/replay/stack.mjs');
  const app = findApp(id), home = path.join(UP, id), run = path.join(home, 'run'), inbox = path.join(home, 'inbox');
  const me = { app: id, title: app.title, pid: process.pid, born: born(process.pid), port, url, since: sec(), state: 'starting', ports: [port], procs: [] };
  // 기록 파일을 만드는 쪽이 하나뿐이라 동시에 둘이 켜도 하나만 간다.
  try { fs.writeFileSync(NOW, JSON.stringify(me), { flag: 'wx' }); } catch { throw new Stop('다른 앱을 켜는 중이에요'); }
  const procs = [], held = [], teardown = [], save = () => writeJson(NOW, me);
  const alive = (p) => p.exitCode === null && p.signalCode === null;
  const start = (cmd, args, env, file) => {
    if (leaving) throw new Stop('끄는 중');
    const fd = fs.openSync(file, 'a');
    const p = spawn(cmd, args, { cwd: ROOT, detached: true, stdio: ['ignore', fd, fd], env: { ...E, ...env } });
    fs.closeSync(fd);
    p.gone = new Promise((r) => { p.on('exit', r); p.on('error', r); });
    procs.push(p);
    if (p.pid) { me.procs.push({ pid: p.pid, born: born(p.pid) }); save(); }
    return p;
  };
  let leaving;
  const leave = (code, why) => (leaving ??= (async () => {
    console.log(`내리는 중 — ${why}`);
    for (const p of [...procs].reverse()) {
      if (!alive(p)) continue;
      signal(p.pid, 'SIGTERM');
      await Promise.race([p.gone, sleep(45_000)]);
      if (alive(p)) { signal(p.pid, 'SIGKILL'); await p.gone; }
    }
    for (const f of [...teardown, ...held].reverse()) try { f(); } catch (e) { console.log(`못 치운 것: ${e.message.split('\n')[0]}`); }
    fs.rmSync(path.join(run, 'sim'), { recursive: true, force: true });
    if (code) fs.writeFileSync(path.join(home, 'fail'), why);
    writeJson(path.join(home, 'last.json'), { at: sec(), why });
    fs.rmSync(NOW, { force: true });
    console.log('다 내렸음');
    process.exit(code);
  })());
  for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => leave(0, '끄라는 말을 받음'));

  try {
    fs.rmSync(run, { recursive: true, force: true });
    for (const d of [run, inbox, path.join(home, 'store')]) fs.mkdirSync(d, { recursive: true });
    if (listeners(port).length) throw new Stop(`포트 ${port} 를 다른 프로그램이 쓰고 있어요 — 건드리지 않았어요`);
    const adapter = loadAdapterManifest(app.dir, app.config);
    // 사람이 여는 벌은 설정의 기본 포트부터 쓴다 — 화면 주소에 그 포트가 적힌 앱이 있다.
    adapter.backends = adapter.backends.map((b) => ({ ...b, replay_ports: [...new Set([b.port_default, ...(b.replay_ports ?? [])].filter(Boolean))] }));
    const hold = async (...a) => { const h = await holdPort(...a); held.push(h.release); me.ports.push(h.port); save(); return h.port; };
    const back = await bootBackends({ adapter, dir: run, db_tag: 'up', when: 'up', env: { SIM_APP_ID: id }, start, hold, alive, tail, teardown, log: console.log, root: ROOT });
    me.sidecars = Object.values(back.sidecars);
    me.health = adapter.backends.filter((b) => b.health?.path && back.ports[b.name]).map((b) => ({ url: `http://${b.host_default ?? '127.0.0.1'}:${back.ports[b.name]}${b.health.path}`, method: b.health.method ?? 'GET', want: b.health.expect_status ?? 200 }));
    save();
    const env = {
      ...back.env, SIM_APP_DIR: app.dir, SIM_PORT: String(port), SIM_HOST: '127.0.0.1', SIM_HOSTS: `${new URL(url).host} 127.0.0.1:${port} localhost:${port}`, SIM_OUT: path.join(run, 'sim'), SIM_INBOX: inbox, SIM_STORE_DIR: path.join(home, 'store'),
      ...channelEnv(),
    };
    const log = path.join(run, 'serve.log');
    if (await start('node', ['sim/core/build/assemble.mjs', app.dir], env, log).gone !== 0) throw new Stop(`설계심 조립 실패\n${tail(log)}`);
    const serve = start('node', ['sim/core/build/serve.mjs'], env, log);
    const code = (p) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'follow', signal: AbortSignal.timeout(20_000) }).then((r) => r.status, () => 0);
    for (let i = 0; !(listeners(port).includes(serve.pid) && await code('/') === 200); i++) {
      if (!alive(serve) || i > 60) throw new Stop(`설계심이 뜨지 않음\n${tail(log)}`);
      await sleep(500);
    }
    // 껍데기만 뜨고 앱 화면이 비어 있는 것을 "떴음" 이라고 하지 않는다.
    for (const lane of app.config.apps ?? []) if (lane.externalUrl?.startsWith('/')) {
      const got = await code(lane.externalUrl);
      if (got !== 200) throw new Stop(`'${lane.label}' 화면이 답하지 않음 (${lane.externalUrl} → ${got})`);
    }
    Object.assign(me, { state: 'up', up_at: sec() }); save();
    console.log(`떴음 ${url}`);
    const use = watchUse(inbox);
    for (const p of [...back.procs, serve]) p.gone.then(() => leave(1, '떠 있던 서버 하나가 죽음'));
    for (;;) {
      await sleep(TICK * 1000);
      if (leaving) break;
      me.last_use = Math.max(me.up_at, use()); save();
      if (sec() - lastUse(me) >= IDLE) await leave(0, `${span(IDLE)} 동안 안 써서 저절로 꺼짐`);
    }
  } catch (e) { await leave(1, e.message); }
  await leaving;
}
/** 시작 기록의 show — 켠 사람이 알아야 하는 값(시험용 계정 등). 로그에는 안 남기고 화면에만 보인다. */
const shown = (c) => (c.sidecars ?? []).flatMap((f) => readJson(f)?.show ?? []).map(({ label, value }) => `\n${label}: ${value}`).join('');
/** 말풍선은 상시 설계심과 같은 채널 사본에 적는다. 기록마다 app_id 가 붙고 감시 장치가 그것으로 intake/<앱>/ 에 나눈다. 사본이 없는 컴퓨터에서는 올리지 않는다. */
function channelEnv() {
  if ((E.SIM_CHANNEL ?? '').trim().toLowerCase() === 'off' || !fs.existsSync(path.join(AO_CHANNEL, '.git'))) return { SIM_CHANNEL: 'off' };
  const who = { NAME: 'sim-air-bot', EMAIL: 'sim-air-bot@curiocity.local' };
  return { SIM_CHANNEL: 'on', SIM_CHANNEL_DIR: AO_CHANNEL, ...Object.fromEntries(['AUTHOR', 'COMMITTER'].flatMap((r) => Object.entries(who).map(([k, v]) => [`GIT_${r}_${k}`, v]))) };
}

// ── 사람이 치는 명령 ──
async function on(id, number) {
  const app = findApp(id), t0 = sec();
  fs.mkdirSync(path.join(UP, id), { recursive: true });
  let c = await current();
  if (c && c.app !== id) throw new Stop(`지금 ${c.title} 이(가) 켜져 있어요 — 한 번에 하나만 켜요. 먼저 끄세요: ds ${c.app} off`, 5);
  if (c?.state === 'up') {
    fs.writeFileSync(TOUCHED, '');
    console.log(`이미 켜져 있음 · ${span(sec() - c.since)}째 · ${c.url}\n지금부터 다시 ${span(IDLE)} 동안 안 쓰면 꺼져요.${shown(c)}`);
    return;
  }
  let child = null;
  const log = path.join(UP, id, 'up.log'), fail = path.join(UP, id, 'fail');
  if (!c) {
    const other = alwaysOn();
    if (other) throw new Stop(`지금 ${other} 이 켜져 있어요 — 메모리가 모자랄 수 있어 멈췄어요. 먼저 끄세요: ds off`, 5);
    const door = pickDoor(number);
    for (const step of loadAdapterManifest(app.dir, app.config).boot.steps) if (step.recipe) {
      const r = spawnSync('node', [path.join(ROOT, 'sim/core/boot/run.mjs'), '--recipe', path.join(app.dir, step.recipe), '--check-only'], { encoding: 'utf8' });
      if (r.status !== 0) throw new Stop(`못 켜요 · ${(r.stderr || r.stdout).trim().replace(/^✗ /, '')}`, r.status ?? 1);
      console.log(r.stdout.trim().split('\n').at(-1));
    }
    console.log('켜는 중… (새 코드면 처음 한 번은 몇 분 걸려요)');
    fs.rmSync(fail, { force: true }); fs.writeFileSync(TOUCHED, '');
    const fd = fs.openSync(log, 'w'), env = { ...E };
    // 허브 안에서 불려도 러너의 "허브가 끝나면 정리" 대상이 되지 않게
    delete env.HUB_RUNNER_HUB; delete env.HUB_RUNNER_SIM_PROCS_DIR;
    child = spawn(process.execPath, [SELF, '--keep', id, String(door.port), door.url], { detached: true, stdio: ['ignore', fd, fd], env, cwd: ROOT });
    fs.closeSync(fd); child.unref();
  }
  while (sec() - t0 < WAIT) {
    await sleep(500);
    c = readJson(NOW);
    if (c?.app === id && c.state === 'up') {
      console.log(`떴음 · ${c.url}\n걸린 시간 ${span(sec() - t0)} · ${span(IDLE)} 동안 안 쓰면 저절로 꺼져요. 끄기: ds ${id} off${shown(c)}`);
      return;
    }
    if (child ? child.exitCode !== null || child.signalCode !== null : !c) throw new Stop(`못 켰음 · ${tail(fail) || readJson(path.join(UP, id, 'last.json'))?.why || tail(log)}\n기록: ${log}`);
  }
  throw new Stop(`아직 켜는 중 (${span(sec() - t0)} 지남) · 잠시 뒤 확인하세요: ds ${id} status`);
}

async function off(id) {
  findApp(id);
  const c = await current();
  if (c?.app !== id) { console.log(`이미 꺼져 있음${c ? ` · 지금 켜져 있는 것은 ${c.title} (끄기: ds ${c.app} off)` : ''}`); return; }
  try { process.kill(c.pid, 'SIGTERM'); } catch { /* 그 사이 끝남 */ }
  for (let i = 0; i < 600 && ours(c); i++) await sleep(200);
  if (ours(c)) throw new Stop(`아직 끄는 중이에요 · 잠시 뒤 확인하세요: ds ${id} status`);
  const last = readJson(NOW) ?? c; // 치우고 나면 없어진다 — 남아 있으면 마지막 기록
  await current();
  const procs = (last.procs ?? []).filter(ours), ports = c.ports.filter((p) => listeners(p).length);
  if (procs.length || ports.length) throw new Stop(`껐지만 남은 것이 있어요 — 프로세스 ${procs.map((p) => p.pid).join(' · ') || 0} · 포트 ${ports.join(' · ') || 0}`);
  console.log(`꺼짐 · ${span(sec() - c.since)} 동안 떠 있었음 · 남은 프로세스 0 · 남은 포트 0 · 말풍선은 그대로`);
}

async function status(id) {
  const c = await current();
  if (id) findApp(id);
  if (!c || (id && c.app !== id)) {
    const last = id && readJson(path.join(UP, id, 'last.json'));
    console.log(`꺼짐${last ? ` · ${clock(last.at)}부터 · ${last.why.split('\n')[0]}` : ''}`);
    if (c) console.log(`지금 켜져 있는 것: ${c.title} (ds ${c.app} status)`);
    console.log(id ? `켜려면 ds ${id} on` : `켤 수 있는 앱: ${startable().map((a) => `ds ${a} on`).join(' · ')}`);
    return;
  }
  if (c.state !== 'up') { console.log(`${c.title} 켜는 중 · ${span(sec() - c.since)} 지남\n${tail(path.join(UP, c.app, 'up.log'), 1)}`); return; }
  const used = lastUse(c), left = Math.max(0, used + IDLE - sec());
  // 껍데기만 보지 않고 앱 서버의 건강 확인 주소도 본다 — 서버는 떠 있는데 DB 가 죽은 것을 "켜짐" 이라고 하지 않는다.
  const checks = [{ url: `http://127.0.0.1:${c.port}/`, method: 'GET', want: 200 }, ...(c.health ?? [])];
  const answers = (await Promise.all(checks.map(({ url, method, want }) => fetch(url, { method, signal: AbortSignal.timeout(10_000) }).then((r) => r.status === want, () => false)))).every(Boolean);
  console.log(answers ? `${c.title} 켜짐 · ${span(sec() - c.since)}째 · ${c.url}` : `⚠ ${c.title} 이 켜져 있어야 하는데 응답이 없음 · 끄고 다시 켜세요: ds ${c.app} off`);
  console.log(`마지막 사용 ${clock(used)} · 이대로 안 쓰면 ${clock(sec() + left)}에 저절로 꺼짐 (${span(left)} 남음)${shown(c)}`);
}

async function main(argv) {
  if (argv[0] === '--keep') return keep(argv[1], Number(argv[2]), argv[3]);
  const [a, b, c] = argv;
  if (a === 'status' && !b) return status(null);
  if (!a || !['on', 'off', 'status'].includes(b) || (c && (b !== 'on' || !/^\d{2,5}$/.test(c)))) throw new Stop('사용법: ds <앱> on | off | status', 2);
  const id = fullName(a);
  return b === 'on' ? on(id, Number(c ?? 443)) : b === 'off' ? off(id) : status(id);
}
if (import.meta.main) main(process.argv.slice(2)).catch((e) => { console.log(`✗ ${e.message}`); process.exitCode = e.code > 0 ? e.code : 1; });
