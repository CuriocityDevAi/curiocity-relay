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
// 미리 구워야 하는 화면(설정의 build_sources · dist_env)은 켜기 전에 굽는다 — 같은 커밋으로 구워 둔 것이 있으면 그대로 쓴다. 여러 어댑터를 묶은 구성도 같은 명령으로 켠다.
// 새로 구운 것은 $SIM_UP_HOME/.baked 에만 두고 화면마다 지금 쓰는 하나만 남긴다. 상시 설계심과 재생기가 구워 둔 것은 읽기만 한다.
// 시험용: SIM_UP_HOME · SIM_UP_PORT(문 없이 이 포트 · 로컬 주소) · SIM_UP_IDLE_SEC · SIM_UP_TICK_SEC · SIM_UP_WAIT · SIM_UP_BAKE_SEC · SIM_UP_APPS(어댑터 폴더들) · SIM_UP_TS_BIN
//        SIM_CHANNEL=off(채널에 안 씀) · SIM_AO_STATE · SIM_AO_HOME · SIM_BOOT_ALWAYS_ON(상시 자리 포트들)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadAdapter, planBoot } from '../sim/core/replay/adapter-manifest.mjs';
import { ALWAYS_ON, listeners } from '../sim/core/replay/ports.mjs';
import { UNKNOWN } from '../sim/core/boot/run.mjs';
import { lastInboxWrite } from './ds-core.mjs';
import { buildLane, cacheDirFor, isCachedBuild, missingScreens, writeSidecar } from './sim-build-fork.mjs';

const SELF = fileURLToPath(import.meta.url), ROOT = path.resolve(path.dirname(SELF), '..');
const E = process.env, HOME = os.homedir();
const UP = E.SIM_UP_HOME ?? path.join(HOME, '.hub-runner/sim-up');
const APPS = E.SIM_UP_APPS ?? path.join(ROOT, 'sim/apps');
const AO_STATE = E.SIM_AO_STATE ?? path.join(HOME, '.hub-runner/sim-always-on');
const AO_CHANNEL = path.join(E.SIM_AO_HOME ?? path.join(HOME, 'curiocity-live/sim-always-on'), 'channel');
const NOW = path.join(UP, 'current.json'), TOUCHED = path.join(UP, 'touched'), CLAIM = path.join(UP, 'by-hand');
const IDLE = Number(E.SIM_UP_IDLE_SEC ?? 3600), TICK = Number(E.SIM_UP_TICK_SEC ?? 30), WAIT = Number(E.SIM_UP_WAIT ?? 570), BAKE_MAX = Number(E.SIM_UP_BAKE_SEC ?? 1800);
const BAKED = path.join(UP, '.baked');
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
const groupAlive = (pid) => { try { process.kill(-pid, 0); return true; } catch { return false; } };
const signal = (pid, sig) => { try { process.kill(-pid, sig); } catch { /* 이미 끝남 */ } };

// ── 어댑터 ──
/** 어댑터(구성이면 묶인 것까지)를 읽는다. 띄우는 법이 없으면 null · 잘못 적었으면 까닭을 던진다. */
function readApp(id, dir = APPS) {
  const at = path.join(dir, id);
  if (!readJson(path.join(at, 'sim.config.json')) || !fs.existsSync(path.join(at, 'manifest.json'))) return null;
  const { config, adapter, laneFrom } = loadAdapter(at), { steps } = planBoot(adapter);
  return steps.length ? { id, dir: at, config, adapter, steps, laneFrom, title: config.title ?? id } : null;
}
/** 이 명령으로 켤 수 있는 앱들. */
export function startable(dir = APPS) {
  return fs.readdirSync(dir).filter((id) => { try { return readApp(id, dir); } catch { return false; } }).sort();
}
/** 켜기 전에 구워야 하는 칸들. owner = 그 칸을 가져온 어댑터 — 구워 둔 것의 자리 이름이라 묶어도 혼자 켤 때와 같은 것을 쓴다. */
export function toBake({ id, config, laneFrom }) {
  return (config.apps ?? []).filter((a) => !a.externalUrl && config.build_sources?.[a.id]?.dist_env).map((a) => {
    const from = laneFrom[a.id], spec = config.build_sources[a.id];
    return { lane: a.id, label: a.label ?? a.id, spec, owner: JSON.stringify(from.config.build_sources?.[a.id]) === JSON.stringify(spec) ? from.id : id };
  });
}
/** 셸이 그 칸에 여는 주소 (sim/core/shell/state.js iframeUrlFor 와 같은 규칙). */
export const laneUrl = (a) => a.externalUrl || (a.mountPath ? a.mountPath.replace(/\/?$/, '/') : `/${a.id}/index.html`);
/** 짧은 이름(sim.config.json 의 short) → 폴더 이름. 폴더 이름이 먼저다. */
export function fullName(name, dir = APPS) {
  if (fs.existsSync(path.join(dir, name))) return name;
  return fs.readdirSync(dir).find((id) => readJson(path.join(dir, id, 'sim.config.json'))?.short === name) ?? name;
}
function known(id) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !fs.existsSync(path.join(APPS, id, 'sim.config.json'))) throw new Stop(`'${id}' 이라는 앱이 없어요. 켤 수 있는 앱: ${startable().join(' · ')}`, 2);
}
function findApp(id) {
  known(id);
  if (!readJson(path.join(APPS, id, 'sim.config.json'))) throw new Stop(`${id} 의 설정을 못 읽었어요 (sim.config.json)`, 2);
  let app; try { app = readApp(id); } catch (e) { throw new Stop(`${id} 의 설정이 틀렸어요 — ${e.message}`, 2); }
  if (!app) throw new Stop(`${id} 은 아직 이 명령으로 못 켜요. 켤 수 있는 앱: ${startable().join(' · ')}`, 2);
  return app;
}

// ── 굽기: 따로 띄운 프로세스가 한다 — 굽는 명령은 끝날 때까지 안 돌아와서, 지키는 프로세스가 직접 하면 끄라는 말을 못 듣는다 ──
/** 굽는 동안 생기는 것의 자리. 시작 기록에 먼저 적어 두어, 어떻게 죽어도 다음 명령이 치운다. */
const bakePlaces = (app, run) => toBake(app).map(({ lane, owner, spec }) => ({
  lane, mirror: spec.local_mirror.replace(/^~/, HOME), worktree: path.join(run, 'bake', lane), pin: `sim-up-${process.pid}-${lane}`, store: path.join(BAKED, owner, lane),
}));
function clearBake({ places = [], tmp } = {}) {
  const git = (dir, ...args) => spawnSync('git', ['-C', dir, ...args], { stdio: 'ignore' });
  for (const { mirror, worktree, pin, store } of places) {
    fs.rmSync(worktree, { recursive: true, force: true, maxRetries: 5 });
    git(mirror, 'worktree', 'remove', '--force', '--force', worktree);
    git(mirror, 'update-ref', '-d', `refs/remotes/origin/${pin}`);
    if (fs.existsSync(store)) for (const f of fs.readdirSync(store)) if (f.endsWith('.tmp')) fs.rmSync(path.join(store, f), { recursive: true, force: true });
  }
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
/** `--bake <앱> <결과 파일>` — 커밋을 고정하고, 없는 것만 굽고, 옛것을 지운다. 어디까지 했는지는 결과 파일에 적는다. */
async function bake(id, file) {
  const app = findApp(id), { places } = readJson(NOW).bake, out = { doing: null, shas: {}, lanes: [] }, save = () => writeJson(file, out);
  const { pinShas, lockWarnings } = await import('../sim/core/replay/stack.mjs');
  const lanes = toBake(app), sources = app.config.build_sources;
  try {
    // 서버 단계가 어느 칸의 커밋을 따르면(ref_from) 그 커밋도 같이 고정한다 — 화면과 서버가 같은 코드여야 한다.
    const names = [...new Set([...lanes.map((l) => l.lane), ...app.steps.map((s) => s.ref_from).filter((n) => sources[n])])];
    const pinned = { id, build_sources: Object.fromEntries(names.map((n) => [n, sources[n]])) };
    out.shas = pinShas(pinned);
    for (const w of lockWarnings(pinned, out.shas)) console.log(w);
    for (const { lane, label, owner, spec } of lanes) {
      const sha = out.shas[lane], sha7 = sha.slice(0, 7), { mirror, worktree, pin, store } = places.find((p) => p.lane === lane);
      const own = { ...spec, worktree, dist_cache: BAKED };
      let dist = [spec, own].map((s) => cacheDirFor(s, owner, lane, sha7)).find((d) => isCachedBuild(d) && !missingScreens({ spec, mirror, sha, dist: d }).length);
      const cached = Boolean(dist);
      if (!cached) {
        out.doing = { lane, label, sha7, since: sec() }; save();
        execFileSync('git', ['-C', mirror, 'update-ref', `refs/remotes/origin/${pin}`, sha]);
        ({ dist } = await buildLane({ appId: owner, laneId: lane, spec: own, refOverride: pin }));
        out.doing = null;
      }
      out.lanes.push({ laneId: lane, sha7, origin_sha7: sha7, branch: spec.ref.replace(/^origin\//, ''), stale: false, cached, dist, dist_env: spec.dist_env, sha_env: spec.sha_env });
      // 여기는 이 명령만 쓰고 한 번에 하나만 켠다 — 지금 커밋 말고는 쓰는 곳이 없다.
      if (fs.existsSync(store)) for (const f of fs.readdirSync(store)) if (f !== sha7) { fs.rmSync(path.join(store, f), { recursive: true, force: true }); console.log(`옛 화면 지움: ${lane} ${f}`); }
      save();
    }
  } catch (e) { out.error = `${out.doing ? `'${out.doing.label}' 화면(${out.doing.sha7}) — ` : ''}${e.message.split('\n')[0]}`; save(); throw e; }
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
  for (const p of left) if (ours(p) || p.pid === c.bake?.pid) signal(p.pid, 'SIGKILL');
  clearBake(c.bake);
  if (c.build_file) fs.rmSync(c.build_file, { force: true });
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
/**
 * 설정의 in_use_by 에 적힌 바깥 프로그램이 지금 돌고 있는가. 앱 서버를 바로 부르는 프로그램은 관찰 기록에 안 남아서, 그 프로그램이 스스로 적는 실행 기록으로 본다.
 * 실행 기록 = JSON { pid, id, until(저절로 끝날 때 · 밀리초) }. 그 번호의 명령줄이 id 로 끝나야 살아 있는 것이다 — 기록만 남았거나 번호를 남이 다시 쓰면 아니다. until 이 지나도 아니다.
 */
export function runningNow(file, now = sec()) {
  const r = readJson(file.replace(/^~(?=\/)/, HOME));
  if (!Number.isInteger(r?.pid) || r.pid < 2 || !/^[0-9a-f]{16}$/.test(r.id) || !(r.until > now * 1000)) return false;
  try { return execFileSync('ps', ['-ww', '-o', 'command=', '-p', String(r.pid)], { encoding: 'utf8', env: { ...E, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'ignore'] }).trim().endsWith(` ${r.id}`); } catch { return false; }
}
/** 부를 때마다 마지막 사용 시각(초)을 준다. now = 지금(초) — 시험은 가짜 시계를 넣는다. */
export function watchUse(inbox, inUseBy = [], now = sec) {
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
    if (inUseBy.some((f) => runningNow(f, now()))) last = Math.max(last, now());
    return Math.max(last, lastInboxWrite(inbox));
  };
}
const touched = () => { try { return Math.floor(fs.statSync(TOUCHED).mtimeMs / 1000); } catch { return 0; } };
const lastUse = (c) => Math.max(c.since, c.up_at ?? 0, c.last_use ?? 0, touched());

/** 사람이 쓰려고 켜는가. 시험용 포트 · CI · 허브가 부른 것은 아니다 — 돈이 드는 값(레시피의 by_hand)은 사람이 켤 때만 넘어간다. */
export const byHand = (env) => !env.SIM_UP_PORT && !env.CI && !byHub(env);
/** 허브가 부른 것인가. SIM_UP_HUB = ds.sh · ssh 를 건너며 허브 표시를 지울 때 대신 남기는 값. */
export const byHub = (env) => Boolean(env.HUB_RUNNER_HUB || env.SIM_UP_HUB);
/** 허브가 켰고 그 뒤로 사람이 켠 적 없는 벌인가 — 허브는 이것만 내린다. 사람이 허브 것 위에 켜면 CLAIM 에 그 벌을 적는다(ds.sh 의 person_on 도 읽는다). */
const claimOf = (c) => `${c.pid} ${c.born}`;
const hubOwned = (c) => { if (!c.hub) return false; try { return fs.readFileSync(CLAIM, 'utf8') !== claimOf(c); } catch { return true; } };
/** 사람이 켤 때만 주는 값이 있는 앱인가 — 있으면 허브가 켠 벌은 가짜 AI 로 돈다. */
const hasPaid = (app) => app.steps.some((s) => s.recipe && readJson(path.join(app.dir, s.recipe))?.steps?.some((x) => x.by_hand?.length));
const hubLine = (c) => (c.hub ? `\n허브가 켬${c.hub_fake ? ' · 가짜 AI' : ''}` : '');

// ── 지키는 프로세스: 띄우고 · 떠 있는 동안 지켜보고 · 어떻게 끝나든 다 내린다 ──
async function keep(id, port, url) {
  const { bootBackends, holdPort } = await import('../sim/core/replay/stack.mjs');
  const app = findApp(id), home = path.join(UP, id), run = path.join(home, 'run'), inbox = path.join(home, 'inbox');
  const me = { app: id, title: app.title, pid: process.pid, born: born(process.pid), port, url, since: sec(), state: 'starting', ports: [port], procs: [], ...(byHub(E) ? { hub: true, hub_fake: hasPaid(app) } : {}) };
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
  /** 굽던 무리까지 다 내리고 굽느라 생긴 것을 치운다. 굽는 프로세스만 죽고 그 밑의 명령이 남아 있을 수 있다. */
  const endBake = async () => {
    const { pid } = me.bake ?? {};
    if (pid) { signal(pid, 'SIGKILL'); for (let i = 0; i < 50 && groupAlive(pid); i++) await sleep(100); }
    clearBake(me.bake);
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
    await endBake();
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
    const { adapter } = app, screens = {}, places = bakePlaces(app, run);
    let shas = {}, built = [];
    if (places.length) {
      const result = path.join(run, 'bake.json'), log = path.join(home, 'bake.log'), t0 = sec();
      fs.rmSync(log, { force: true });
      me.bake = { places, tmp: fs.mkdtempSync(path.join(os.tmpdir(), 'sim-up-bake-')) }; save();
      const p = start(process.execPath, [SELF, '--bake', id, result], { TMPDIR: me.bake.tmp }, log);
      me.bake.pid = p.pid; save();
      for (let done = false; !done;) {
        done = await Promise.race([p.gone.then(() => true), sleep(300).then(() => false)]);
        const doing = done ? null : readJson(result)?.doing ?? null;
        if (JSON.stringify(doing) !== JSON.stringify(me.baking ?? null)) { me.baking = doing; save(); }
        if (!done && sec() - t0 > BAKE_MAX) throw new Stop(`화면을 ${span(BAKE_MAX)} 안에 못 구웠어요 · 굽는 기록: ${log}`);
      }
      const got = readJson(result);
      if (p.exitCode !== 0) throw new Stop(`화면을 못 구웠어요 · ${got?.error ?? (p.signalCode ? `굽는 도중 강제로 끝남 (${p.signalCode} · 메모리가 모자랐을 수 있어요)` : tail(log, 1))}\n굽는 기록: ${log}\n${tail(log, 6)}`);
      await endBake(); delete me.bake;
      ({ shas, lanes: built } = got);
      for (const l of built) Object.assign(screens, { [l.dist_env]: l.dist, ...(l.sha_env ? { [l.sha_env]: l.sha7 } : {}) });
      save();
      console.log(`화면 준비됨 · ${built.map((l) => `${l.laneId} ${l.sha7}${l.cached ? ' (구워 둔 것)' : ''}`).join(' · ')} · ${span(sec() - t0)}`);
    }
    // 사람이 여는 벌은 설정의 기본 포트부터 쓴다 — 화면 주소에 그 포트가 적힌 앱이 있다.
    adapter.backends = adapter.backends.map((b) => ({ ...b, replay_ports: [...new Set([b.port_default, ...(b.replay_ports ?? [])].filter(Boolean))] }));
    const hold = async (...a) => { const h = await holdPort(...a); held.push(h.release); me.ports.push(h.port); save(); return h.port; };
    const back = await bootBackends({ adapter, shas, dir: run, db_tag: 'up', when: 'up', env: { SIM_APP_ID: id, SIM_BOOT_BY_HAND: E.SIM_BOOT_BY_HAND ?? '' }, start, hold, alive, tail, teardown, log: console.log, root: ROOT });
    me.sidecars = Object.values(back.sidecars);
    me.health = adapter.backends.filter((b) => b.health?.path && back.ports[b.name]).map((b) => ({ url: `http://${b.host_default ?? '127.0.0.1'}:${back.ports[b.name]}${b.health.path}`, method: b.health.method ?? 'GET', want: b.health.expect_status ?? 200 }));
    save();
    const env = {
      ...back.env, ...screens, SIM_APP_DIR: app.dir, SIM_PORT: String(port), SIM_HOST: '127.0.0.1', SIM_HOSTS: `${new URL(url).host} 127.0.0.1:${port} localhost:${port}`, SIM_OUT: path.join(run, 'sim'), SIM_INBOX: inbox, SIM_STORE_DIR: path.join(home, 'store'),
      ...channelEnv(),
    };
    if (built.length) { me.build_file = writeSidecar({ port, lanes: built }); save(); teardown.push(() => fs.rmSync(me.build_file, { force: true })); } // 화면의 커밋 표시가 읽는다
    const log = path.join(run, 'serve.log');
    if (await start('node', ['sim/core/build/assemble.mjs', app.dir], env, log).gone !== 0) throw new Stop(`설계심 조립 실패\n${tail(log)}`);
    const serve = start('node', ['sim/core/build/serve.mjs'], env, log);
    const code = (p) => fetch(new URL(p, `http://127.0.0.1:${port}/`), { redirect: 'follow', signal: AbortSignal.timeout(20_000) }).then((r) => r.status, () => 0);
    for (let i = 0; !(listeners(port).includes(serve.pid) && await code('/') === 200); i++) {
      if (!alive(serve) || i > 60) throw new Stop(`설계심이 뜨지 않음\n${tail(log)}`);
      await sleep(500);
    }
    // 껍데기만 뜨고 앱 화면이 비어 있는 것을 "떴음" 이라고 하지 않는다.
    for (const lane of app.config.apps ?? []) {
      const at = laneUrl(lane), got = await code(at);
      if (got !== 200) throw new Stop(`'${lane.label ?? lane.id}' 화면이 답하지 않음 (${at} → ${got})`);
    }
    Object.assign(me, { state: 'up', up_at: sec() }); save();
    console.log(`떴음 ${url}`);
    const use = watchUse(inbox, app.config.in_use_by);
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
const bakingLine = ({ baking: b }) => `화면 굽는 중 · ${b.label} (${b.sha7}) · ${span(sec() - b.since)} 지남`;
/** 시작 기록의 show — 켠 사람이 알아야 하는 값(시험용 계정 등). 로그에는 안 남기고 화면에만 보인다. */
const showOf = (c) => (c.sidecars ?? []).flatMap((f) => readJson(f)?.show ?? []).filter((s) => s.needs !== UNKNOWN);
const shown = (c) => showOf(c)
  .map(({ label, value, path: at }) => `\n${label}: ${at ? new URL(at, c.url) : value}`).join('');
/** 켜짐 줄에 적는 주소 = show 에서 open 이라 적힌 화면. 뿌리(/)는 늘 설계심의 겉이라, 앱 화면을 바로 열 앱은 open 을 적는다. 없으면 뿌리. */
const openUrl = (c) => new URL(showOf(c).find((s) => s.open && s.path)?.path ?? '/', c.url).href;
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
  if (c?.hub_fake && byHand(E)) { // 사람이 켜면 늘 진짜 — 허브가 켜 둔 가짜에 얹히지 않는다
    console.log('허브가 켜 둔 것(가짜 AI)을 내리고 다시 켜요 · 말풍선은 그대로, 시험 주문은 처음부터예요.');
    await off(id); c = await current();
  }
  if (c?.hub && !byHub(E)) fs.writeFileSync(CLAIM, claimOf(c)); // 여기부터 사람 것
  if (c?.state === 'up') {
    fs.writeFileSync(TOUCHED, '');
    console.log(`이미 켜져 있음 · ${span(sec() - c.since)}째 · ${openUrl(c)}\n지금부터 다시 ${span(IDLE)} 동안 안 쓰면 꺼져요.${hubLine(c)}${shown(c)}`);
    return;
  }
  let child = null;
  const log = path.join(UP, id, 'up.log'), fail = path.join(UP, id, 'fail');
  if (!c) {
    const other = alwaysOn();
    if (other) throw new Stop(`지금 ${other} 이 켜져 있어요 — 메모리가 모자랄 수 있어 멈췄어요. 먼저 끄세요: ds off`, 5);
    const door = pickDoor(number);
    for (const step of app.steps) if (step.recipe) {
      const r = spawnSync('node', [path.join(ROOT, 'sim/core/boot/run.mjs'), '--recipe', path.join(app.dir, step.recipe), '--check-only'], { encoding: 'utf8' });
      if (r.status !== 0) throw new Stop(`못 켜요 · ${(r.stderr || r.stdout).trim().replace(/^✗ /, '')}`, r.status ?? 1);
      console.log(r.stdout.trim().split('\n').at(-1));
    }
    console.log('켜는 중… (새 코드면 처음 한 번은 몇 분 걸려요)');
    fs.rmSync(fail, { force: true }); fs.writeFileSync(TOUCHED, '');
    const fd = fs.openSync(log, 'w'), env = { ...E, SIM_BOOT_BY_HAND: byHand(E) ? '1' : '', SIM_UP_HUB: byHub(E) ? '1' : '' };
    // 허브 안에서 불려도 러너의 "허브가 끝나면 정리" 대상이 되지 않게
    delete env.HUB_RUNNER_HUB; delete env.HUB_RUNNER_SIM_PROCS_DIR;
    child = spawn(process.execPath, [SELF, '--keep', id, String(door.port), door.url], { detached: true, stdio: ['ignore', fd, fd], env, cwd: ROOT });
    fs.closeSync(fd); child.unref();
  }
  let told = '';
  while (sec() - t0 < WAIT) {
    await sleep(500);
    c = readJson(NOW);
    if (child && c?.app === id && c.hub && !byHub(E)) { // 허브와 겹쳐 졌다 — 내 것이 물러난 뒤 허브 것 위에 켜는 길로 다시 (R0-1219-FI)
      if (child.exitCode === null && child.signalCode === null) continue;
      return on(id, number);
    }
    if (c?.app === id && c.baking) { const now = `${c.baking.lane} ${Math.floor((sec() - c.baking.since) / 60)}`; if (now !== told) console.log(bakingLine(c)); told = now; }
    if (c?.app === id && c.state === 'up') {
      console.log(`떴음 · ${openUrl(c)}\n걸린 시간 ${span(sec() - t0)} · ${span(IDLE)} 동안 안 쓰면 저절로 꺼져요. 끄기: ds ${id} off${hubLine(c)}${shown(c)}`);
      return;
    }
    if (child ? child.exitCode !== null || child.signalCode !== null : !c) throw new Stop(`못 켰음 · ${tail(fail) || readJson(path.join(UP, id, 'last.json'))?.why || tail(log)}\n기록: ${log}`);
  }
  throw new Stop(`아직 켜는 중 (${span(sec() - t0)} 지남) · 잠시 뒤 확인하세요: ds ${id} status`);
}

async function off(id) {
  known(id); // 켠 뒤에 설정이 틀려져도 끌 수는 있어야 한다
  const c = await current();
  if (c?.app !== id) { console.log(`이미 꺼져 있음${c ? ` · 지금 켜져 있는 것은 ${c.title} (끄기: ds ${c.app} off)` : ''}`); return; }
  if (byHub(E) && !hubOwned(c)) throw new Stop('사람이 켠 것이라 허브는 내리지 않아요 · 사람이 텔레그램이나 허브 밖 터미널에서 ds off 하면 꺼져요', 5);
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
  if (id) known(id);
  if (!c || (id && c.app !== id)) {
    const last = id && readJson(path.join(UP, id, 'last.json'));
    console.log(`꺼짐${last ? ` · ${clock(last.at)}부터 · ${last.why.split('\n')[0]}` : ''}`);
    if (c) console.log(`지금 켜져 있는 것: ${c.title} (ds ${c.app} status)`);
    console.log(id ? `켜려면 ds ${id} on` : `켤 수 있는 앱: ${startable().map((a) => `ds ${a} on`).join(' · ')}`);
    return;
  }
  if (c.state !== 'up') { console.log(`${c.title} 켜는 중 · ${span(sec() - c.since)} 지남\n${c.baking ? bakingLine(c) : tail(path.join(UP, c.app, 'up.log'), 1)}${hubLine(c)}`); return; }
  const used = lastUse(c), left = Math.max(0, used + IDLE - sec());
  // 껍데기만 보지 않고 앱 서버의 건강 확인 주소도 본다 — 서버는 떠 있는데 DB 가 죽은 것을 "켜짐" 이라고 하지 않는다.
  const checks = [{ url: `http://127.0.0.1:${c.port}/`, method: 'GET', want: 200 }, ...(c.health ?? [])];
  const answers = (await Promise.all(checks.map(({ url, method, want }) => fetch(url, { method, signal: AbortSignal.timeout(10_000) }).then((r) => r.status === want, () => false)))).every(Boolean);
  console.log(answers ? `${c.title} 켜짐 · ${span(sec() - c.since)}째 · ${openUrl(c)}` : `⚠ ${c.title} 이 켜져 있어야 하는데 응답이 없음 · 끄고 다시 켜세요: ds ${c.app} off`);
  console.log(`마지막 사용 ${clock(used)} · 이대로 안 쓰면 ${clock(sec() + left)}에 저절로 꺼짐 (${span(left)} 남음)${hubLine(c)}${shown(c)}`);
}

async function main(argv) {
  if (argv[0] === '--keep') return keep(argv[1], Number(argv[2]), argv[3]);
  if (argv[0] === '--bake') return bake(argv[1], argv[2]);
  const [a, b, c] = argv;
  if (a === 'status' && !b) return status(null);
  if (!a || !['on', 'off', 'status'].includes(b) || (c && (b !== 'on' || !/^\d{2,5}$/.test(c)))) throw new Stop('사용법: ds <앱> on | off | status', 2);
  const id = fullName(a);
  return b === 'on' ? on(id, Number(c ?? 443)) : b === 'off' ? off(id) : status(id);
}
if (import.meta.main) main(process.argv.slice(2)).catch((e) => { console.log(`✗ ${e.message}`); process.exitCode = e.code > 0 ? e.code : 1; });
