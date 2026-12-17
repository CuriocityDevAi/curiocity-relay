// M3-1217-R · 설계심 e2e 를 앱 설정마다 한 project 로 — 타임라인 고르기(C) · 실패 창 바로 쓰기(D) 가 같이 쓴다.
//   project 이름 = sim/apps/<id> 어댑터 id. globalSetup 은 고른 project(--project) 의 앱만 띄운다 · 안 고르면 전부.
//   · build_sources 가 있는 앱(빌드해서 띄우는 앱) → ../own-stack.mjs 그대로 (새 DB · 빈 채널 · SIM_PORT · SIM_CHANNEL_DIR)
//   · 그 밖의 앱 → 매니페스트 boot.cmd 로 앱 서버를 띄우고(포트 = sim.config forwards.port) 빈 포트에 설계심 셸 한 벌 + 빈 채널
//     포트 · 채널은 SIM_PORT__<ID> · SIM_CHANNEL_DIR__<ID> 로 넘긴다 (상시 서버 8093~8098 · 실채널은 쓰지 않는다).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ownStack from '../own-stack.mjs';
import { ROOT, EnvError, holdPort } from '../../../sim/core/replay/stack.mjs';
import { loadConfig } from '../../sim-build-fork.mjs';
import { loadManifest } from '../../../sim/core/loop/manifest.mjs';
import { makeTestChannel } from '../../../sim/core/replay/test-channel.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const suffix = (app) => app.replace(/\W/g, '_').toUpperCase();
const ownStackApp = (app) => !!loadConfig(app).build_sources;
/** 이 앱 project 가 쓰는 환경 변수 이름 — own-stack 앱은 예전 이름 그대로. */
export const envOf = (app) => (ownStackApp(app) ? { port: 'SIM_PORT', channel: 'SIM_CHANNEL_DIR' } : { port: 'SIM_PORT__' + suffix(app), channel: 'SIM_CHANNEL_DIR__' + suffix(app) });

/**
 * 앱 설정별 project. 앱마다 다른 것은 데이터로만 준다 (시험 몸통에는 앱 이름 · 레인 이름을 박지 않는다).
 *   ready = 첫 레인이 다 떴다고 볼 testid 고르개 · walk = 첫 레인에서 실제로 누를 차례 (없으면 단계를 지도에서 만들어 넣는다)
 *   reset = walk 앞에 보이는 동안 누르는 것(차례마다 최대 5번 · 앞 회차 상태 지우기 · 없으면 건너뜀)
 */
export function appProjects({ fallbackPort = 8196, viewport = { width: 1440, height: 1000 } } = {}) {
  const apps = [
    { app: 'meros-pos-cd', ready: '[data-testid^="product-handle_"]', walk: [{ css: '[data-testid^="product-handle_"][data-testid$="_card"]', text: 'croissant' }, { testid: 'product-detail-add-to-cart' }],
      // reset = walk 앞에 (보이면) 누를 것 — 앞 회차가 남긴 장바구니를 비워 다른 레인이 처음 화면에서 시작하게 (M2-1217-AQ)
      reset: [{ css: '[data-testid^="chip-waiting-order_"]' }, { testid: 'quantity-trash' }] },
    // 견본 앱 — 레인은 바깥 주소(externalUrl)라 누른 것이 단계로 잡히지 않는다 · 지도(action_map)도 없다 → walk 없음
    { app: 'sample-toy', ready: '[data-testid]', walk: null },
  ];
  return apps.map((m) => ({ name: m.app, metadata: m, use: { baseURL: `http://127.0.0.1:${process.env[envOf(m.app).port] ?? fallbackPort}`, viewport } }));
}

/** 명령줄에서 고른 project — playwright 가 globalSetup 에 알려주지 않아 argv 에서 읽는다. */
function chosen(all) {
  const argv = process.argv, out = [];
  argv.forEach((a, i) => { if (a === '--project' && argv[i + 1]) out.push(argv[i + 1]); else if (a.startsWith('--project=')) out.push(a.slice(10)); });
  return out.length ? all.filter((n) => out.includes(n)) : all;
}

async function manifestStack(app, dir) {
  const cfg = loadConfig(app), appPort = cfg.forwards?.port;
  if (!appPort) throw new EnvError(`${app}: sim.config forwards.port 가 없어 앱 서버 포트를 모름`);
  const boot = loadManifest(app, { port: String(appPort) }).resolved.boot ?? {};
  if (!boot.cmd) throw new EnvError(`${app}: manifest boot.cmd 가 없음`);
  const procs = [], log = path.join(dir, 'boot.log'), serveLog = path.join(dir, 'serve.log');
  const start = (cmd, args, env, file) => { const fd = fs.openSync(file, 'a'); const p = spawn(cmd, args, { cwd: ROOT, detached: true, stdio: ['ignore', fd, fd], env: { ...process.env, ...env } }); fs.closeSync(fd); p.gone = new Promise((r) => { p.on('exit', r); p.on('error', r); }); procs.push(p); return p; };
  const stop = async () => { for (const p of procs.reverse()) { try { process.kill(-p.pid, 'SIGTERM'); } catch {} await Promise.race([p.gone, sleep(3000)]); } };
  const tail = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').slice(-15).join('\n') : '');
  try {
    // 1) 앱 서버 — 그 포트가 이미 답하면 그것을 쓴다 (견본 앱 포트는 설정에 박혀 있어 옮길 수 없다 · 시험은 앱 상태를 바꾸지 않음)
    const up = await fetch(`http://127.0.0.1:${appPort}/`, { signal: AbortSignal.timeout(2000) }).then((r) => r.status < 500, () => false);
    if (up) console.log(`  ${app} 앱 서버 ${appPort} 이미 떠 있음 — 그대로 씀`);
    else {
      const p = start('bash', ['-c', boot.cmd], {}, log);
      const signal = boot.ready_signal ? String(boot.ready_signal) : null, until = Date.now() + 1000 * Number(boot.cold_time_sec ?? 30);
      while (signal ? !tail(log).includes(signal) : false) {
        if (Date.now() > until || p.exitCode !== null) throw new EnvError(`${app} 앱 서버가 뜨지 않음\n` + tail(log));
        await sleep(250);
      }
      if (!signal) await sleep(1000);
      console.log(`  ${app} 앱 서버 ${appPort} 띄움`);
    }
    // 2) 설계심 셸 — 빈 포트 · 임시 폴더 · 빈 채널
    const ports = Array.from({ length: 40 }, (_, i) => 8197 + i);
    const { port: simPort, release } = await holdPort(ports, `${app} 설계심`);
    const channel = makeTestChannel(dir);
    const env = { SIM_APP: app, SIM_PORT: String(simPort), SIM_OUT: path.join(dir, 'sim'), SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'), SIM_CHANNEL: 'on', SIM_CHANNEL_DIR: channel };
    const assembled = start('node', ['sim/core/build/assemble.mjs', 'apps/' + app], env, serveLog);
    if (await assembled.gone !== 0) throw new EnvError(`${app} 설계심 조립 실패\n` + tail(serveLog));
    release();
    const serve = start('node', ['sim/core/build/serve.mjs'], env, serveLog);
    for (let i = 0; ; i++) {
      if (serve.exitCode !== null || i > 60) throw new EnvError(`${app} 설계심이 뜨지 않음\n` + tail(serveLog));
      if (await fetch(`http://127.0.0.1:${simPort}/sim-config.json`).then((r) => r.ok, () => false)) break;
      await sleep(500);
    }
    console.log(`  ${app} 설계심 ${simPort} 띄움 · 채널 ${channel}`);
    return { simPort, channel, stop };
  } catch (e) { await stop(); throw e; }
}

export default async function appStacks(config) {
  // 매니페스트로 띄우는 앱을 먼저 — own-stack 이 process.env 에 남기는 값이 그 앱 셸로 새지 않게
  const names = chosen(config.projects.map((p) => p.name)).sort((a, b) => ownStackApp(a) - ownStackApp(b)), downs = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-apps-'));
  const down = async () => { for (const d of downs.reverse()) await d?.(); fs.rmSync(dir, { recursive: true, force: true }); };
  try {
    for (const app of names) {
      const env = envOf(app);
      if (process.env[env.port] && (ownStackApp(app) ? process.env.SIM_CHANNEL_DIR || process.env.SIM_OFF_PORT : process.env[env.channel])) continue; // 따로 준 것을 쓴다
      if (ownStackApp(app)) { downs.push(await ownStack(config)); continue; }
      const s = await manifestStack(app, fs.mkdtempSync(path.join(dir, app + '-')));
      downs.push(s.stop);
      Object.assign(process.env, { [env.port]: String(s.simPort), [env.channel]: s.channel });
    }
  } catch (e) { await down(); throw e; }
  return down;
}
