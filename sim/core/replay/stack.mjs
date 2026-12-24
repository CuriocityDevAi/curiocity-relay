// sim/core/replay/stack.mjs — M3-1213-G (L3): 지정한 SHA 의 앱 + 매번 새 시드 DB + 설계심 한 벌을 빈 포트에 띄우고, 어떻게 끝나든 치운다.
//   상시 서버의 포트 · DB · 채널 · 빌드 작업 폴더를 쓰지 않는다. 재생기와 실제 앱 시험(scripts/__tests__/sim-*)이 같이 쓴다.

import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expand, loadAdapterManifest, pick, planBoot, readyPattern } from './adapter-manifest.mjs';
import { ALWAYS_ON, listeners } from './ports.mjs';
import { buildLane, cacheDirFor, isCachedBuild, loadConfig, missingScreens, writeSidecar } from '../../../scripts/sim-build-fork.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
/** 시험한 앱이 아니라 시험하는 환경의 문제 — 빨강이 아니라 오류로 끝낸다. */
export class EnvError extends Error {}

const home = (p) => p.replace(/^~/, os.homedir());
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GUARD = 20_000;
/**
 * 빈 포트를 골라 놓아줄 때까지 잡아 둔다. 서버는 고른 뒤 한참 있다 떠서, 그 사이 다른 벌이 같은 포트를 고를 수 있다.
 * 잡는 법 = 짝 포트(+20000)를 이 프로세스가 열어 둔다. 동시에 잡아도 OS 가 하나만 주고, 프로세스가 죽으면 저절로 풀린다.
 */
export async function holdPort(list, what, { locksDir = null, lockFiles = [] } = {}) {
  // 잠금 폴더 · 파일 이름은 어댑터 boot 단계 선언(locks_dir · lock_files)에서 온다 — 없으면 잠금 파일은 보지 않는다.
  const locks = locksDir ? path.join(process.env.TMPDIR ?? '/tmp', locksDir) : null;
  for (const port of list) {
    if (ALWAYS_ON.includes(port)) continue;
    const guard = net.createServer((s) => s.destroy());
    if (!await new Promise((r) => { guard.once('error', () => r(false)); guard.listen(port + GUARD, '127.0.0.1', () => r(true)); })) continue;
    guard.unref();
    // 잡은 뒤에 본다 — 먼저 보면 보고 나서 잡기까지 사이에 남의 서버가 뜰 수 있다.
    if (!listeners(port).length && !(locks && lockFiles.some((t) => fs.existsSync(path.join(locks, expand(t, { port })))))) return { port, release: () => guard.close() };
    guard.close();
  }
  throw new EnvError(`${what} 에 쓸 빈 포트가 없음 (${list.join(' · ')})`);
}

/** 앱마다 시험할 커밋을 하나로 고정한다 — 도중에 main 이 움직여도 같은 코드를 시험한다. */
export function pinShas(config, given = {}) {
  if (!config.build_sources) throw new EnvError(`어댑터 ${config.id} 는 커밋을 고정할 수 없음 — sim.config.json 에 build_sources 선언이 있어야 함`);
  const known = Object.keys(config.build_sources), strange = Object.keys(given).filter((lane) => !known.includes(lane));
  if (strange.length) throw new EnvError(`--sha 의 레인을 모름: ${strange.join(' · ')} (이 어댑터의 레인: ${known.join(' · ')})`);
  return Object.fromEntries(Object.entries(config.build_sources).map(([lane, spec]) => {
    const mirror = home(spec.local_mirror), branch = spec.ref.replace(/^origin\//, '');
    if (!fs.existsSync(path.join(mirror, '.git'))) throw new EnvError(`${lane} 저장소가 없음: ${mirror}`);
    const want = given[lane];
    try {
      if (!want) git(mirror, 'fetch', '-q', 'origin', branch);
      else if (!/^[0-9a-f]{7,40}$/.test(want)) throw new Error('SHA 모양이 아님');
      else try { git(mirror, 'cat-file', '-e', `${want}^{commit}`); } catch { git(mirror, 'fetch', '-q', 'origin', want); }
      return [lane, git(mirror, 'rev-parse', '--verify', `${want ?? 'FETCH_HEAD'}^{commit}`)];
    } catch (e) {
      throw new EnvError(`${lane} 의 ${want ? `SHA ${want}` : branch} 를 찾을 수 없음 — ${String(e.stderr || e.message).trim().split('\n')[0]}`);
    }
  }));
}

/** 앱은 저장소 폴더에 깔린 패키지로 굽고 돈다 — 시험할 SHA 의 잠금 파일이 그 폴더와 다르면 다른 버전으로 시험하는 것이다. */
export function lockWarnings(config, shas) {
  return Object.entries(config.build_sources).filter(([, s]) => s.lock).flatMap(([lane, s]) => {
    const mirror = home(s.local_mirror), file = path.join(mirror, s.lock), hash = (...a) => { try { return git(mirror, ...a); } catch { return null; } };
    const want = hash('rev-parse', `${shas[lane]}:${s.lock}`), have = fs.existsSync(file) ? hash('hash-object', file) : null;
    return want === have ? [] : [`⚠ ${lane}@${shas[lane].slice(0, 7)} 의 ${s.lock} 이 ${s.local_mirror} 에 깔린 것과 다름 — 패키지는 깔려 있는 버전으로 시험함`];
  });
}

/** @param {{ appId, shas?:object, dir:string, channelDir?:string, log?:(s:string)=>void }} o  channelDir 이 없으면 SIM_CHANNEL=off (채널에 쓰지 않음) */
export async function bootStack({ appId, shas, dir, channelDir = null, log = () => {} }) {
  const config = loadConfig(appId), rules = config.replay;
  shas ??= pinShas(config);
  fs.mkdirSync(dir, { recursive: true });
  const pin = `sim-replay-pin-${process.pid}-${path.basename(dir)}`, serveLog = path.join(dir, 'serve.log');
  const procs = [], undo = [], teardown = [];
  const adapter = loadAdapterManifest(path.join(ROOT, 'sim/apps', appId), config);
  const start = (cmd, args, env, file) => {
    const fd = fs.openSync(file, 'a');
    const p = spawn(cmd, args, { cwd: ROOT, detached: true, stdio: ['ignore', fd, fd], env: { ...process.env, ...env } });
    fs.closeSync(fd);
    p.gone = new Promise((r) => { p.on('exit', r); p.on('error', r); });
    procs.push(p);
    return p;
  };
  // 잡은 포트는 서버까지 다 내린 뒤(stop 의 맨 끝)에 놓는다.
  const hold = async (list, what, locks) => { const { port, release } = await holdPort(list, what, locks); undo.push(release); return port; };
  const alive = (p) => p.exitCode === null && p.signalCode === null;
  const tail = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').slice(-12).join('\n') : '');

  let stopping;
  // 설계심을 먼저 내린다 — 백엔드 정리는 그 포트에 붙어 있는 프로세스를 전부 죽인다.
  const stop = () => (stopping ??= (async () => {
    for (const p of [...procs].reverse()) {
      if (!alive(p)) continue;
      try { process.kill(-p.pid, 'SIGTERM'); } catch { /* 이미 끝남 */ }
      await Promise.race([p.gone, sleep(45_000)]);
      if (alive(p)) { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 이미 끝남 */ } await p.gone; }
    }
    // 백엔드 스크립트가 스스로 못 치웠을 때를 위해 한 번 더 — 이번에 만든 이름만(boot 단계 db.log_pattern).
    for (const f of teardown.splice(0)) undo.push(f);
    const left = [];
    for (const f of undo.reverse()) try { f(); } catch (e) { left.push(e.message.split('\n')[0]); }
    if (left.length) log('⚠ 못 치운 것: ' + left.join(' · '));
  })());

  try {
    // 1) 앱 빌드 — 같은 SHA 의 결과가 있으면 그대로 쓴다. 새로 구울 때는 상시 서버와 다른 작업 폴더에서.
    const env = {}, lanes = [];
    for (const [laneId, spec] of Object.entries(config.build_sources)) {
      const mirror = home(spec.local_mirror), sha = shas[laneId];
      let dist = cacheDirFor(spec, appId, laneId, sha.slice(0, 7));
      if (!isCachedBuild(dist) || missingScreens({ spec, mirror, sha, dist }).length) {
        log(`앱 빌드 ${laneId}@${sha.slice(0, 7)} (처음 보는 SHA)`);
        const worktree = path.join(dir, 'build-' + laneId);
        git(mirror, 'update-ref', `refs/remotes/origin/${pin}`, sha);
        undo.push(() => git(mirror, 'update-ref', '-d', `refs/remotes/origin/${pin}`), () => { if (fs.existsSync(worktree)) git(mirror, 'worktree', 'remove', '--force', worktree); });
        ({ dist } = await buildLane({ appId, laneId, refOverride: pin, spec: { ...spec, worktree } }));
      }
      Object.assign(env, { [spec.dist_env]: dist, [spec.sha_env]: sha.slice(0, 7) });
      lanes.push({ laneId, sha7: sha.slice(0, 7), origin_sha7: sha.slice(0, 7), branch: null, stale: false, cached: true, dist });
    }
    // 포트는 다 구운 뒤에 고른다 — 굽는 1분 사이에 다른 벌이 그 포트를 잡을 수 있다.
    // 2) 백엔드 0~N — 어댑터 선언(boot.steps · backends) 순서대로. 앱 이름 · 스크립트 경로 · DB 이름 모양은 전부 선언에서.
    const backends = await bootBackends({ adapter, shas, dir, db_tag: 'replay', when: 'replay', env: { SIM_APP_ID: appId }, start, hold, alive, tail, teardown, log });
    const simPort = await hold(rules.ports.sim, '설계심');
    const sidecar = writeSidecar({ port: simPort, lanes });
    undo.push(() => fs.rmSync(sidecar, { force: true }));
    const first = backends.list[0] ?? null, spPort = first?.port ?? null, bootstrap = backends.sidecars.bootstrap ?? null;

    // 3) 설계심
    const simEnv = {
      ...env, SIM_APP: appId, SIM_PORT: String(simPort), ...backends.env, SIM_OUT: path.join(dir, 'sim'), SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'),
      ...(channelDir ? { SIM_CHANNEL: 'on', SIM_CHANNEL_DIR: channelDir } : { SIM_CHANNEL: 'off' }),
    };
    const assembled = start('node', ['sim/core/build/assemble.mjs', 'apps/' + appId], simEnv, serveLog);
    if (await assembled.gone !== 0) throw new EnvError('설계심 조립 실패\n' + tail(serveLog));
    const serve = start('node', ['sim/core/build/serve.mjs'], simEnv, serveLog);
    const url = `http://127.0.0.1:${simPort}`;
    const up = () => fetch(url + '/sim/replay-start', { signal: AbortSignal.timeout(10_000) }).then((r) => r.json()).then((r) => r.start, () => null).catch(() => null);
    let seen = null;
    for (let i = 0; i < 60 && !seen?.seed?.data_sha256; i++) {
      if (!alive(serve)) throw new EnvError('설계심이 뜨지 않음\n' + tail(serveLog));
      await sleep(500);
      if (listeners(simPort).includes(serve.pid)) seen = await up(); // 답이 와도 남의 서버일 수 있다 — 내가 띄운 것이 듣고 있을 때만 믿는다
    }
    if (!seen?.seed?.data_sha256) throw new EnvError('설계심에서 새 DB 의 상품을 못 읽음\n' + tail(serveLog));

    // 같은 백엔드에 설계심을 하나 더 (설정만 다르게 켜 보는 시험용). 포트를 돌려준다.
    const addSim = async (more) => {
      const port = await hold(rules.ports.sim, '둘째 설계심');
      const second = start('node', ['sim/core/build/serve.mjs'], { ...simEnv, SIM_PORT: String(port), ...more }, serveLog);
      for (let i = 0; i < 60; i++) { if (listeners(port).includes(second.pid) && await fetch(`http://127.0.0.1:${port}/`).then((r) => r.ok, () => false)) return port; await sleep(500); }
      throw new EnvError('둘째 설계심이 뜨지 않음\n' + tail(serveLog));
    };

    return {
      addSim, bootstrap, simPort, spPort, url, dir, inbox: simEnv.SIM_INBOX, start: seen, stop,
      /** 서버가 아직 멀쩡한지 — 빨강이 앱 탓인지 환경 탓인지 가른다. */
      ports: backends.ports, sidecars: backends.sidecars,
      healthy: async () => backends.procs.every(alive) && alive(serve) && !!(await up())?.seed?.data_sha256,
      /** 앞 손님을 비운다 (앱이 정한 방법으로). 스크립트가 적은 SIM_REPLAY_이름=값 은 대본에 넘긴다. */
      reset: () => new Promise((ok, no) => {
        const p = spawn('node', [path.join(ROOT, rules.reset), bootstrap], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
        let out = '';
        for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; });
        p.on('close', (code) => (code === 0 ? ok(Object.fromEntries([...out.matchAll(/^(SIM_REPLAY_\w+)=(\S+)$/gm)].map((m) => [m[1], m[2]]))) : no(new EnvError('앞 손님 화면을 비우지 못함 — ' + out.trim().slice(0, 400)))));
      }),
    };
  } catch (e) {
    await stop();
    throw e instanceof EnvError ? e : new EnvError(e.message);
  }
}

/**
 * 어댑터 선언대로 백엔드를 띄운다 (계획서 5절): 포트 잡기(replay_ports) → cmd → ready_signal 대기 → 건강 확인 → require 확인.
 * 어느 단계 · 어느 백엔드가 안 떴는지 한 줄로 말하고 EnvError 로 끝낸다. 같은 shared_id 백엔드는 한 번만 띄워 포트를 나눠 쓴다.
 * @returns {{ list:{name,port}[], ports:Record<string,number>, env:Record<string,string>, sidecars:Record<string,string>, procs:object[] }}
 */
export async function bootBackends({ adapter, shas = {}, dir, db_tag, when = 'replay', env: extraEnv = {}, start, hold, alive, tail, teardown = [], log = () => {}, root = ROOT }) {
  let plan;
  try { plan = planBoot(adapter); } catch (e) { throw new EnvError(`어댑터 boot 선언 오류 — ${e.message}`); }
  const byName = Object.fromEntries(adapter.backends.map((b) => [b.name, b]));
  const ports = {}, env = {}, sidecars = {}, procs = [], list = [];
  for (const [i, step] of plan.steps.entries()) {
    const b = step.backend ? byName[step.backend] : null;
    const who = b ? `백엔드 '${b.name}'` : `단계 '${step.name}'`;
    const port = b ? await hold(b.replay_ports ?? [], `${who}`, { locksDir: step.locks_dir, lockFiles: step.lock_files ?? [] }) : null;
    const vars = { port, db_tag, ref: step.ref_from ? shas[step.ref_from] : undefined, repo: root, HOME: os.homedir() };
    const file = path.join(dir, i === 0 ? 'boot.log' : `boot-${step.name}.log`);
    // 셸 없이 띄운다 — 자리표시 값(포트 · SHA)만 끼우고 공백으로 나눈다.
    // recipe 단계 = 어댑터 폴더의 레시피를 코어의 범용 띄우기(sim/core/boot/run.mjs)로 돈다 — 어댑터에 실행 코드를 두지 않는다.
    const [cmd, ...args] = step.recipe
      ? ['node', path.join(ROOT, 'sim/core/boot/run.mjs'), '--recipe', path.join(path.dirname(adapter.file), step.recipe), ...(port ? ['--port', String(port)] : []), ...(vars.ref ? ['--ref', vars.ref] : [])]
      : expand(step.cmd, vars).split(/\s+/).filter(Boolean);
    log(`${who} 띄우기 (단계 ${step.name}${port ? ` · 포트 ${port}` : ''})`);
    fs.writeFileSync(file, '');
    // SIM_BOOT_BY_HAND: 사람이 켠 것이라고 부르는 쪽이 말할 때만 1 — 바깥 환경에서 물려받지 않는다.
    // 먼저 뜬 백엔드의 포트도 넘긴다 — 앞단처럼 다른 백엔드의 주소를 아는 단계가 그때 고른 포트를 쓰게.
    const p = start(cmd, args, { ...(step.recipe ? { SIM_BOOT_BY_HAND: '' } : {}), ...extraEnv, ...env, ...Object.fromEntries(Object.entries(step.env ?? {}).map(([k, v]) => [k, expand(v, vars)])) }, file);
    procs.push(p);
    if (step.db?.log_pattern && step.db.drop_on_teardown) teardown.push(() => dropDb(step.db, fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''));
    for (const sc of step.sidecars ?? []) {
      sidecars[sc.name] = expand(sc.path, vars);
      if (sc.lifetime === 'teardown-with-boot') teardown.push(() => fs.rmSync(sidecars[sc.name], { force: true }));
    }
    const ready = readyPattern(step.ready_signal, vars), limit = (step.ready_timeout_sec ?? 300) * 1000, until = Date.now() + limit;
    while (!ready.test(fs.readFileSync(file, 'utf8'))) {
      if (!alive(p)) throw new EnvError(`${who} 가 뜨지 않음 (단계 ${step.name} · 프로세스 끝남)\n` + tail(file));
      if (Date.now() > until) throw new EnvError(`${who} 가 ${limit / 1000}초 안에 뜨지 않음 (단계 ${step.name})\n` + tail(file));
      await sleep(200);
    }
    if (b?.health?.path) {
      const want = b.health.expect_status ?? 200, url = `http://${b.host_default ?? '127.0.0.1'}:${port}${b.health.path}`;
      const got = await fetch(url, { method: b.health.method ?? 'GET', signal: AbortSignal.timeout((b.health.timeout_sec ?? 10) * 1000) }).then((r) => r.status, (e) => e.message);
      if (got !== want) throw new EnvError(`${who} 가 건강 확인에 답하지 않음 (${b.health.path} → ${got} · 기대 ${want})`);
    }
    for (const r of step.require ?? []) {
      if ((r.when ?? 'always') !== 'always' && r.when !== when) continue;
      let have;
      try { have = pick(JSON.parse(fs.readFileSync(sidecars[r.sidecar], 'utf8')), r.path); } catch (e) { throw new EnvError(`${who} 의 사이드카 '${r.sidecar}' 를 못 읽음 — ${e.message.split('\n')[0]}`); }
      if (JSON.stringify(have) !== JSON.stringify(r.equals)) throw new EnvError(`${r.message ?? `${who} 의 ${r.sidecar}.${r.path} 가 ${JSON.stringify(r.equals)} 아님`} (${JSON.stringify(have)})`);
    }
    if (b) {
      ports[b.name] = port;
      list.push({ name: b.name, port });
      if (b.port_env) env[b.port_env] = String(port);
    }
  }
  // 나눠 쓰는 백엔드(같은 shared_id) — 주인 포트를 그대로.
  for (const [name, ownerName] of Object.entries(plan.alias)) {
    ports[name] = ports[ownerName];
    if (byName[name].port_env) env[byName[name].port_env] = String(ports[ownerName]);
  }
  return { list, ports, env, sidecars, procs };
}

/** 이번 부트가 만든 DB 만 지운다 — 이름은 부트 로그에서 db.log_pattern 으로 찾은 것. */
function dropDb(db, bootLog) {
  const name = new RegExp(db.log_pattern, 'm').exec(bootLog)?.[1];
  if (!name || !/^\w+$/.test(name)) return;
  if ((db.engine ?? 'postgres') !== 'postgres') return;
  execFileSync('psql', ['-h', process.env.DB_HOST ?? 'localhost', '-U', process.env.DB_USERNAME ?? 'postgres', '-d', 'postgres', '-qc', `DROP DATABASE IF EXISTS ${name} WITH (FORCE)`], { stdio: 'ignore', env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD ?? 'postgres' } });
}

/** 설계심 앞에 서서 앱 HTML 에만 조각을 끼워 넣는 통로 — 앱이 망가진 것을 흉내 낸다. late_reply = 그 요청의 답만 늦게 준다(느린 서버). */
export async function breakProxy(port, broken) {
  const { html: inject, late_reply: late } = typeof broken === 'string' ? { html: broken } : broken;
  const server = http.createServer((req, res) => {
    const up = http.request({ host: '127.0.0.1', port, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity' } }, (r) => {
      const at = req.url.split('?')[0];
      if (late && req.method === late.method && new RegExp(late.path).test(at)) { setTimeout(() => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }, late.ms); return; }
      if (!/text\/html/.test(r.headers['content-type'] ?? '') || at === '/') { res.writeHead(r.statusCode, r.headers); r.pipe(res); return; }
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => {
        const { 'content-length': _, 'transfer-encoding': __, ...headers } = r.headers;
        res.writeHead(r.statusCode, headers);
        res.end(Buffer.concat(chunks).toString().replace('</head>', () => inject + '</head>'));
      });
    });
    up.on('error', () => res.destroy());
    req.pipe(up);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { port: server.address().port, close: () => { server.closeAllConnections(); server.close(); } };
}

/** 이 저장소에는 node_modules 가 없다 — 앱 저장소에 깔린 Playwright 를 빌려 쓴다. */
export function findModules(config) {
  const hit = [ROOT, ...Object.values(config.build_sources).map((s) => home(s.local_mirror))].map((d) => path.join(d, 'node_modules')).find((d) => fs.existsSync(path.join(d, '@playwright/test/cli.js')));
  if (!hit) throw new EnvError('Playwright 가 깔린 곳을 못 찾음');
  return hit;
}
