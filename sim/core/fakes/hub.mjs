// M3-1218-A · U10 · 가짜 통로 공통 틀. 설정 fakes[] 마다 작은 HTTP 서버를 127.0.0.1 빈 포트에 띄우고,
// 앱에 줄 환경 변수(env_base_url)와 새는 길 막기 환경 변수를 만들어 준다. 기록은 주입받은 시계 · 번호로만 찍어
// 같은 입력이면 매번 같은 기록이 나온다(포트 · 실제 시각은 기록에 넣지 않는다).
//
// 왜 MSW 가 아니라 HTTP 서버인가: 앱은 다른 프로세스(wrangler dev → workerd)로 돈다. MSW 는 같은 node 프로세스의
// fetch 만 가로채므로 닿지 않는다. 앱이 읽는 "바깥 API 주소" 환경 변수를 이 서버로 돌리는 것이 유일하게 프로세스 · 런타임과 무관한 길.
// 단 env 주소 바꾸기는 앱이 env 를 읽을 때만 지켜 준다. 앱이 주소를 코드에 박으면 guard 가 막는다 — node 앱만(preload) ·
// workerd 는 Miniflare API 로 띄울 때만(workerdOutbound). 설정 fake_runtimes 에 선언한 파일 경로로 떠 있는 프로세스마다 장치가 붙어야 verdict 초록(선언이 없으면 빨강).
// 앱은 launch() 로 띄운다: 값 파일이 없는 임시 복사본 · 빈 환경 + 설정의 가짜 값(isolate.mjs). 장치가 못 막는 길로 나가도 진짜 계정 값이 없다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { readFakes, readRuntimes, blockedHosts } from './config.mjs';
import { createWhatsappFake } from './whatsapp.mjs';
import { createLlmFake } from './llm.mjs';
import { workerdOutbound } from './guard.mjs';
import { judgeRuntimes, realScript } from './processes.mjs';
import { readFakeEnv } from './credentials.mjs';
import { createBox } from './isolate.mjs';
import { readFakeFiles } from './allow-files.mjs';

/** serves 값 → 가짜 만들기. 새 가짜 종류는 여기 한 줄 + 파일 하나. */
export const DEFAULT_HANDLERS = Object.freeze({ whatsapp_cloud: createWhatsappFake, llm_table: createLlmFake });
/** 이 가짜를 쓰는 앱은 바깥 계정 값도 가짜로 받아야 하고, 무엇으로 도는지(fake_runtimes)도 적어야 한다. */
export const REQUIRED_CREDENTIALS = Object.freeze({ whatsapp_cloud: ['token', 'phone_id'] });

/** 설계심 시계 기본: 시작 시각에서 부를 때마다 1초씩(재생이 늘 같게). */
export function steppingClock(startIso = '2026-01-01T00:00:00.000Z', stepMs = 1000) {
  let t = Date.parse(startIso);
  return () => { const v = new Date(t).toISOString(); t += stepMs; return v; };
}

/** 앞붙이 · 번호 기본: prefix-0001, prefix-0002 … (앞붙이마다 따로 셈) */
export function counterIds() {
  const n = new Map();
  return (prefix) => { const k = (n.get(prefix) || 0) + 1; n.set(prefix, k); return `${prefix}-${String(k).padStart(4, '0')}`; };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const realDir = (d) => { try { return fs.realpathSync.native(d); } catch { return d; } };

function listen(server, host) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, host, () => resolve(server.address().port));
  });
}

/** 붙은 장치 한 줄. process = 실제 파일 경로. 파일을 못 찾으면 빈칸으로 두어 어떤 선언과도 맞지 않는다(모르는 장치를 초록으로 세지 않는다). */
const guardEntry = (g, root) => ({
  runtime: String(g?.runtime ?? ''), process: realScript(g?.process, root) || '', pid: Number.isInteger(g?.pid) ? g.pid : null, at: Date.now(),
  ways: Array.isArray(g?.ways) ? g.ways.map(String) : [],
});

/**
 * 가짜 통로를 띄운다.
 * @param opts.manifest  { fakes[], lanes[], fake_runtimes[], fake_env{}, fake_files[] } (manifest v3 모양) — 또는 같은 이름으로 opts 에 따로
 *                       fake_env = 앱에 더 줄 비밀 아닌 값 { 이름: 값 } (credentials.mjs readFakeEnv)
 *                       fake_files = 임시 자리에 더 복사할 앱 파일 경로(코드 · 정적 파일이 아닌 것 · allow-files.mjs)
 *                       fake_runtimes = 막아야 할 실행기 [{ runtime, process }] (config.mjs readRuntimes)
 * @param opts.root      앱 리포 뿌리(전체 경로) · fake_runtimes 의 상대 경로를 여기서 푼다
 * @param opts.listProcesses () => 떠 있는 프로세스 목록 또는 null(모름) · 시험용 (기본 processes.mjs)
 * @param opts.now       () => 시각 글 (기본 steppingClock)
 * @param opts.nextId    (prefix) => id (기본 counterIds)
 * @param opts.handlers  serves → 만들기 (기본 DEFAULT_HANDLERS)
 * @param opts.servesByName serves 칸이 없을 때 name → serves 대응(설정 쪽 보충 · 코어에 앱 이름 0)
 * @returns { launch(), skipped(), env, fakes{name→api}, log(), problems(), leaks(), close() } · 앱은 launch() 로만 띄운다
 */
export async function startFakes(opts = {}) {
  const src = opts.manifest || { fakes: opts.fakes, lanes: opts.lanes, fake_runtimes: opts.fake_runtimes, fake_env: opts.fake_env, fake_files: opts.fake_files };
  const { fakes, problems: fakeProblems } = readFakes(src.fakes || []);
  const { runtimes, problems: runtimeProblems } = readRuntimes(src.fake_runtimes, { root: opts.root });
  const servesOf = opts.servesByName || {};
  const root = opts.root ? realDir(opts.root) : process.cwd();
  const credentials = fakes.flatMap((f) => f.credentials);
  const extra = readFakeEnv(src.fake_env, [...fakes.map((f) => f.env), ...credentials.map((c) => c.env)]);
  const more = readFakeFiles(src.fake_files);
  const cfg = [...fakeProblems, ...runtimeProblems, ...extra.problems, ...more.problems];
  for (const f of fakes) {
    const kinds = REQUIRED_CREDENTIALS[f.serves || servesOf[f.name]] || [];
    if (kinds.length && !runtimes && !runtimeProblems.length) cfg.push(`${f.name}: fake_runtimes 가 없다 — 앱이 무엇으로 도는지 [{ runtime, process }] 로 적는다`);
    for (const kind of kinds) {
      if (!f.credentials.some((c) => c.kind === kind)) cfg.push(`${f.name}: credentials 에 가짜 ${kind} 가 없다 — { env, kind: "${kind}", value } 로 적는다`);
    }
  }
  if (cfg.length) throw new Error(`가짜 설정이 틀렸다 — 띄우지 않음\n  ${cfg.join('\n  ')}`);
  const host = opts.host || '127.0.0.1';
  const now = opts.now || steppingClock();
  const nextId = opts.nextId || counterIds();
  const handlers = { ...DEFAULT_HANDLERS, ...(opts.handlers || {}) };

  const log = [];
  const problems = [];
  const leaks = [];
  const guards = [];
  let seq = 0;
  const leakEntry = (leak) => ({ fake: null, kind: 'leak', url: String(leak.url ?? ''), host: String(leak.host ?? ''), method: String(leak.method ?? ''), via: String(leak.via ?? '') });
  const add = (list, entry) => { const e = { seq: ++seq, ...entry }; log.push(e); if (list) list.push(e); return e; };

  const servers = [];
  const api = {};
  const env = {};
  try {
    for (const f of fakes) {
      const serves = f.serves || servesOf[f.name];
      const make = serves && handlers[serves];
      if (!make) throw new Error(`가짜 ${f.name}: serves(${JSON.stringify(serves ?? null)}) 에 맞는 만들기가 없다 · 아는 것: ${Object.keys(handlers).join(', ')}`);
      const ctx = {
        lanes: src.lanes || [],
        now,
        nextId,
        record: (e) => add(null, { fake: f.name, ...e }),
        fail: (e) => add(problems, { fake: f.name, kind: 'error', ...e }),
      };
      const fake = make(f, ctx);
      const server = http.createServer(async (req, res) => {
        let out;
        try {
          const text = await readBody(req);
          let json = null;
          if (text) { try { json = JSON.parse(text); } catch { json = null; } }
          const path = new URL(req.url, 'http://x').pathname;
          out = fake.handle({ method: req.method, path, headers: req.headers, text, json });
          if (!out) {
            ctx.fail({ reason: '모르는 길', method: req.method, path });
            out = { status: 404, body: { error: 'sim fake: 모르는 길' } };
          }
        } catch (err) {
          ctx.fail({ reason: '가짜 안 오류', message: String(err?.message || err) });
          out = { status: 500, body: { error: 'sim fake: 안 오류' } };
        }
        res.writeHead(out.status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(out.body));
      });
      servers.push(server);
      const port = await listen(server, host);
      const base = `http://${host}:${port}`;
      env[f.env] = base;
      api[f.name] = { ...fake, baseUrl: base };
    }

    // 새는 길 알림 받는 곳(다른 프로세스의 guard-preload 가 POST)
    const control = http.createServer(async (req, res) => {
      const text = await readBody(req).catch(() => '');
      if (req.method === 'POST' && new URL(req.url, 'http://x').pathname === '/leak') {
        let leak = {};
        try { leak = JSON.parse(text); } catch { /* 빈 기록도 새는 길로 센다 */ }
        add(leaks, leakEntry(leak));
        res.writeHead(204); res.end(); return;
      }
      if (req.method === 'POST' && new URL(req.url, 'http://x').pathname === '/guard') {
        let g = {};
        try { g = JSON.parse(text); } catch { /* 이름 없는 장치로 남는다(선언과 맞지 않음) */ }
        guards.push(guardEntry(g, root));
        res.writeHead(204); res.end(); return;
      }
      res.writeHead(404); res.end();
    });
    servers.push(control);
    const cport = await listen(control, host);
    for (const c of credentials) env[c.env] = c.value;
    env.SIM_FAKES_BLOCK = blockedHosts(fakes).join(',');
    env.SIM_FAKES_LEAK_URL = `http://${host}:${cport}/leak`;
    env.SIM_FAKES_GUARD_URL = `http://${host}:${cport}/guard`;
  } catch (err) {
    await Promise.all(servers.map((s) => new Promise((r) => (s.listening ? s.close(() => r()) : r()))));
    throw err;
  }

  let closed = false;
  let box = null;
  return {
    env,
    /**
     * 앱을 띄운다 → ChildProcess. 값 파일이 없는 임시 복사본(isolate.mjs)에서, 빈 환경 + 가짜 값만으로. 만들지 못하면 던진다.
     * @param opts.cwd 리포 뿌리 기준 상대 경로 · opts.stdio spawn 과 같음. command · args 의 리포 경로는 복사본 경로로 바뀐다.
     */
    launch(command, args, launchOpts) {
      if (closed) throw new Error('앱을 띄우지 않음 — 이미 닫았다');
      if (!runtimes) throw new Error('앱을 띄우지 않음 — fake_runtimes 가 없다(앱이 무엇으로 도는지 모름)');
      const control = Object.fromEntries(Object.entries(env).filter(([k]) => k.startsWith('SIM_FAKES_')));
      const values = { ...extra.values, ...Object.fromEntries(Object.entries(env).filter(([k]) => !k.startsWith('SIM_FAKES_'))) };
      box ??= createBox({ root, alias: opts.root && path.resolve(opts.root), entries: runtimes.map((r) => r.file), files: more.rules, values, control });
      return box.launch(command, args, launchOpts);
    },
    /** 허락한 종류가 아니라 임시 자리에 복사하지 않은 앱 파일 이름들(첫 launch 뒤). 앱이 파일을 못 찾을 때 본다 */
    skipped: () => box?.skipped() ?? [],
    fakes: api,
    hosts: blockedHosts(fakes),
    /** 앱 프로세스 밖(이 프로세스)에서 새는 길을 알릴 때 */
    reportLeak: (leak) => add(leaks, leakEntry(leak)),
    /** 이 프로세스 안에서 막는 장치를 붙였을 때 알린다(예: installGuard) · { runtime, process(파일 경로), pid(없으면 이 프로세스), ways } */
    attachGuard: (g) => { guards.push(guardEntry({ pid: process.pid, ...g }, root)); },
    /** workerd 앱을 Miniflare API 로 띄울 때 `outboundService` 로 넘길 함수(붙은 장치로 센다). opts.process = 선언한 워커 시작 파일 경로. Miniflare 는 이 프로세스에서 바로 띄운다(판정이 부모 pid 로 workerd 를 찾는다). wrangler dev CLI 에는 넣을 곳이 없다. */
    workerdOutbound(opts = {}) {
      guards.push(guardEntry({ runtime: 'workerd', process: opts.process, pid: process.pid, ways: ['workerd.outbound'] }, root));
      return workerdOutbound({ hosts: blockedHosts(fakes), onLeak: (leak) => { add(leaks, leakEntry(leak)); }, forward: opts.forward });
    },
    guards: () => guards.map(({ at, ...g }) => structuredClone(g)),
    log: () => log.map((e) => structuredClone(e)),
    problems: () => problems.map((e) => structuredClone(e)),
    leaks: () => leaks.map((e) => structuredClone(e)),
    /**
     * 판정: 새는 길 · 정해진 답 없음 · 모르는 길이 하나라도 있거나, 막을 호스트가 있는데 선언한 프로그램(실제 파일 경로)으로 지금 떠 있는
     * 프로세스 중 장치가 안 붙은 것이 있으면(또는 하나도 안 떠 있거나 · 목록을 모르거나 · 선언이 없으면) red. 앱이 떠 있는 동안 부른다.
     * 예: wrangler dev 로 돈 workerd 앱은 CLI(node)에 장치가 몇 개 붙어도 workerd 가 비어 빨강.
     */
    verdict: () => {
      const needed = blockedHosts(fakes).length > 0;
      const missing = needed && runtimes ? judgeRuntimes({ runtimes: box ? runtimes.map((r) => ({ ...r, files: [r.file, box.toBox(r.file)] })) : runtimes, guards, roots: box ? [root, box.dir] : [root], read: opts.listProcesses }) : [];
      const undeclared = needed && !runtimes;
      const unguarded = undeclared || missing.length > 0;
      const reasons = [];
      if (leaks.length) reasons.push(`새는 길 ${leaks.length}`);
      if (problems.length) reasons.push(`문제 ${problems.length}`);
      if (undeclared) reasons.push('어느 실행기인지 모름(fake_runtimes 선언 없음)');
      for (const m of missing) reasons.push(`막는 장치 없음: ${m.runtime}(${m.process}) · ${m.why}${m.pids.length ? ` · pid ${m.pids.join(', ')}` : ''}`);
      return { red: reasons.length > 0, leaks: leaks.length, problems: problems.length, unguarded, missing, reasons };
    },
    async close() {
      if (closed) return;
      closed = true;
      await box?.close();
      for (const s of servers) s.closeAllConnections?.();
      await Promise.all(servers.map((s) => new Promise((r) => (s.listening ? s.close(() => r()) : r()))));
    },
  };
}
