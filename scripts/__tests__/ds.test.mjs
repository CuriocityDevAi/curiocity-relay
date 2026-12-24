// M1-1213-M: ds on · off · status + 1시간 자동 종료 + 텔레그램 글 해석.
// 실행: node --test scripts/__tests__/ds.test.mjs   (가짜 슬롯 · 문자는 파일로만 · 상시 서버 무접촉)
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { idleDecision, isOperation, scanLog, lastInboxWrite, parseCommand, isAllowed } from '../ds-core.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DS = path.join(SCRIPTS, 'ds.sh');
const CTRL = path.join(SCRIPTS, 'sim-always-on.sh');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN = 60;
const T0 = 1_800_000_000;
const line = (sec, method, p) => JSON.stringify({ at: new Date(sec * 1000).toISOString(), method, path: p, query: {}, status: 200 }) + '\n';

describe('자동 종료 판단 (시계를 돌려서)', () => {
  const d = (min, extra = {}) => idleDecision({ now: T0 + min * MIN, at: T0, lastOp: 0, ...extra });
  it('49분 = 그대로 · 50분 = 경고 1번 · 59분 = 안 꺼짐 · 60·61분 = 꺼짐', () => {
    assert.equal(d(49).action, 'none');
    assert.deepEqual(d(50), { action: 'warn', lastUse: T0, left: 600 });
    assert.equal(d(59, { warnedFor: T0 }).action, 'none');
    assert.equal(d(60).action, 'off');
    assert.equal(d(61, { warnedFor: T0 }).action, 'off');
  });
  it('조작 1번 뒤에는 다시 60분 · 경고도 다시 한 번', () => {
    const lastOp = T0 + 55 * MIN;
    assert.equal(d(61, { lastOp, warnedFor: T0 }).action, 'none');
    assert.equal(d(55 + 51, { lastOp, warnedFor: T0 }).action, 'warn');
    assert.equal(d(55 + 61, { lastOp, warnedFor: lastOp }).action, 'off');
  });
});

describe('조작 = 저절로 오는 요청을 뺀 것', () => {
  it('폴링 · 서버 자기 호출은 조작 아님', () => {
    for (const p of ['/customer-display/snapshots/active', '/customer-display/snapshots/active?x=1', '/admin/pos/registers/rss_1/snapshot',
      '/admin/pos/registers/sloc_1/snapshot', '/admin/pos/orders/order_1/qris-status', '/admin/users/me']) assert.equal(isOperation('GET', p), false, p);
    assert.equal(isOperation('OPTIONS', '/admin/draft-orders'), false);
  });
  it('담기 · 결제 · 손님 화면 입력 · 화면 열기는 조작', () => {
    for (const [m, p] of [['POST', '/admin/draft-orders'], ['POST', '/admin/pos/orders/order_1/tenders'], ['POST', '/customer-display/customer-flow'],
      ['PATCH', '/customer-display/snapshots/ordsnap_1'], ['GET', '/admin/products']]) assert.equal(isOperation(m, p), true, p);
  });
  it('기록은 새로 붙은 줄만 읽고 · 덜 써진 줄은 다음 회에 · 파일이 새로 시작되면 처음부터', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-log-')); const f = path.join(dir, 'l.jsonl');
    try {
      assert.deepEqual(scanLog(f), { offset: 0, lastOp: 0 });
      fs.writeFileSync(f, line(T0, 'POST', '/admin/draft-orders') + line(T0 + 9, 'GET', '/customer-display/snapshots/active'));
      const a = scanLog(f); assert.equal(a.lastOp, T0); assert.equal(a.offset, fs.statSync(f).size);
      const next = line(T0 + 60, 'POST', '/admin/pos/orders/o/tenders');
      fs.appendFileSync(f, next.slice(0, 70));
      const b = scanLog(f, a.offset); assert.deepEqual(b, { offset: a.offset, lastOp: 0 });
      fs.appendFileSync(f, next.slice(70));
      assert.equal(scanLog(f, b.offset).lastOp, T0 + 60);
      fs.writeFileSync(f, line(T0 + 99, 'POST', '/x'));
      assert.equal(scanLog(f, 10 ** 9).lastOp, T0 + 99);
    } finally { fs.rmSync(dir, { recursive: true }); }
  });
  it('저장 파일: 승인 · 말풍선은 세고 서버가 쓰는 standin.json 은 안 셈', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-inbox-'));
    try {
      const put = (rel, sec) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, '{}'); fs.utimesSync(p, sec, sec); };
      put('standin.json', T0 + 500); assert.equal(lastInboxWrite(dir), 0);
      put('2026.json', T0); put('approvals/a.json', T0 + 60); assert.equal(lastInboxWrite(dir), T0 + 60);
    } finally { fs.rmSync(dir, { recursive: true }); }
  });
});

describe('텔레그램 글 해석', () => {
  it('대소문자 · 공백 · 마침표 · ds 만', () => {
    for (const t of ['ds on', 'Ds on', ' DS  ON ', 'ds\non', 'Ds On.', '/ds on']) assert.equal(parseCommand(t), 'all-on', t);
    assert.equal(parseCommand('DS OFF'), 'all-off');
    for (const t of ['ds', 'Ds ', 'ds status', 'DS Status']) assert.equal(parseCommand(t), 'status', t);
  });
  it('오타 · 덧붙은 말은 실행하지 않고 안내 · ds 로 시작 안 하면 상관없는 글', () => {
    for (const t of ['ds onn', 'ds 켜', 'ds on off', 'ds on; rm -rf /']) assert.equal(parseCommand(t), 'help', t);
    for (const t of ['dson', 'ads on', '설계심 ds on', '', null]) assert.equal(parseCommand(t), 'none', String(t));
  });
  it('allowlist 의 사람만', () => {
    assert.equal(isAllowed('111', { allowFrom: ['111'] }), true);
    for (const [u, a] of [['222', { allowFrom: ['111'] }], ['', { allowFrom: [''] }], ['111', {}], ['111', null]]) assert.equal(isAllowed(u, a), false);
  });
});

describe('문자 보내기', () => {
  it('한 번 끊기면 다시 보냄 · 토큰은 출력에 없음', () => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-tg-'));
    try {
      fs.mkdirSync(path.join(home, '.peer-watch'));
      fs.writeFileSync(path.join(home, '.peer-watch/telegram.env'), 'TELEGRAM_BOT_TOKEN=FAKE-TOKEN\nTELEGRAM_CHAT_ID=1\n');
      const stub = path.join(home, 'stub.mjs');
      fs.writeFileSync(stub, "let n=0;globalThis.fetch=async()=>{if(++n===1)throw Object.assign(new Error('x'),{cause:{code:'ECONNRESET'}});return{ok:true,json:async()=>({})}};");
      const o = spawnSync('node', ['--import', stub, path.join(SCRIPTS, 'ds-core.mjs'), 'notify', '글'], { env: { ...process.env, HOME: home }, encoding: 'utf8' });
      assert.equal(o.status, 0); assert.equal(o.stdout.trim(), 'sent'); assert.match(o.stderr, /ECONNRESET/); assert.doesNotMatch(o.stdout + o.stderr, /FAKE-TOKEN/);
    } finally { fs.rmSync(home, { recursive: true }); }
  });
});

// ── 셸 통합: 가짜 슬롯(http 2개) ─────────────────────────────────────────────
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const R = (c) => ({ relay: c.repeat(40), storeport: 'b'.repeat(40), fork: 'c'.repeat(40) });

async function rig(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-ao-'));
  const ports = []; while (ports.length < 4) { const p = await freePort(); if (!ports.includes(p)) ports.push(p); }
  const server = path.join(dir, 'srv.mjs');
  fs.writeFileSync(server, "import http from 'http';for(const p of process.argv.slice(2))http.createServer((q,r)=>r.end('ok')).listen(+p,'127.0.0.1');\n");
  const slot = path.join(dir, 'slot.sh');
  // FAKE_BAD = 이 relay sha 로는 안 뜸 · started.log = 몇 번 떴는지
  fs.writeFileSync(slot, `#!/bin/bash
while [ $# -gt 0 ]; do case "$1" in --sp-port) SP=$2;; --sim-port) SIM=$2;; esac; shift; done
echo "$SP" >> "${dir}/started.log"
[ -f "${dir}/bad" ] && { rm -f "${dir}/bad"; exit 4; }
sleep "$(cat "${dir}/slow" 2>/dev/null || echo 0)"
exec node "${server}" "$SP" "$SIM"
`);
  const env = {
    ...process.env, SIM_AO_HOME: path.join(dir, 'home'), SIM_AO_STATE: path.join(dir, 'state'),
    SIM_AO_A_SP: String(ports[0]), SIM_AO_A_SIM: String(ports[1]), SIM_AO_B_SP: String(ports[2]), SIM_AO_B_SIM: String(ports[3]),
    SIM_AO_SLOT_CMD: slot, SIM_AO_RELAY_DIR: dir, SIM_AO_TAILSCALE: 'off', SIM_AO_RUNNER_STATE: path.join(dir, 'none'), SIM_AO_MEM_FREE: '80',
    SIM_AO_HEALTH_TIMEOUT: '30', SIM_AO_STOP_WAIT: '5', SIM_AO_REMOTE_JSON: JSON.stringify(R('a')), SIM_DS_NOTIFY: 'off', SIM_DS_BOOT_ID: 'boot-1',
    SIM_DS_ACCESS: path.join(dir, 'access.json'), SIM_UP_HOME: path.join(dir, 'up'), SIM_DS_APP_SOON: '60', ...extra,
  };
  fs.writeFileSync(env.SIM_DS_ACCESS, JSON.stringify({ dmPolicy: 'allowlist', allowFrom: ['111'] }));
  const f = (...p) => path.join(dir, ...p);
  const read = (...p) => { try { return fs.readFileSync(f(...p), 'utf8'); } catch { return ''; } };
  const run = (script, args, e = {}) => spawnSync('bash', [script, ...args], { env: { ...env, ...e }, encoding: 'utf8', timeout: 100_000 });
  let daemon = null;
  return {
    dir, env, ports, f, read,
    ds: (...a) => run(DS, a), dsEnv: (e, ...a) => run(DS, a, e), ctrl: (a, e) => run(CTRL, a, e),
    bg: (...a) => new Promise((res) => { let out = ''; const c = spawn('bash', [DS, ...a], { env }); c.stdout.on('data', (b) => { out += b; }); c.on('close', (code) => res({ code, out })); }),
    up: async (i) => { try { return (await fetch(`http://127.0.0.1:${ports[i]}/`)).status === 200; } catch { return false; } },
    starts: () => read('started.log').split('\n').filter(Boolean).length,
    want: () => read('state', 'ds', 'want').split(' ')[0],
    op: (sec, m, p) => { fs.mkdirSync(f('home', 'inbox', 'observer'), { recursive: true }); fs.appendFileSync(f('home', 'inbox', 'observer', 'http-proxy.jsonl'), line(sec, m, p)); },
    startDaemon: (e = {}) => { daemon = spawn('bash', [CTRL, '--daemon'], { env: { ...env, ...e }, stdio: 'ignore' }); return daemon; },
    close: async () => {
      if (daemon && daemon.exitCode == null) { daemon.kill('SIGTERM'); await Promise.race([new Promise((r) => daemon.on('close', r)), sleep(15_000)]); }
      run(CTRL, ['--stop']); fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
const until = async (fn, ms, what) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return; await sleep(300); } assert.fail(`시간 초과: ${what}`); };

describe('ds.sh 단독 (컨트롤러 없이)', () => {
  let r; before(async () => { r = await rig(); }); after(() => r.close());

  it('꺼진 상태: off = 이미 꺼져 있음 · 동시에 on 두 번 = 한 벌만', async () => {
    const [a, b] = await Promise.all([r.bg('point', 'on'), r.bg('point', 'on')]);
    assert.equal(a.code, 0, a.out); assert.equal(b.code, 0, b.out);
    assert.match(a.out + b.out, /떴음 · http:\/\/127\.0\.0\.1:\d+\/\n걸린 시간 .*버전 설계심 aaaaaaa/);
    assert.equal(r.starts(), 1); assert.equal(await r.up(1), true);
  });
  it('잠금: 동시에 12명이 와도 한 번에 한 명 · 기다린 쪽도 빠짐없이 실행 · 버려진 잠금은 치움', async () => {
    const lock = r.f('state', 'tick.lock'); fs.mkdirSync(lock, { recursive: true }); fs.writeFileSync(path.join(lock, 'pid'), '999999');
    const body = `SIM_AO_SOURCE_ONLY=1 source "${CTRL}"; job(){ mkdir "${r.f('crit')}" || echo OVERLAP; sleep 0.1; rmdir "${r.f('crit')}"; echo RAN; }; with_lock_wait 60 job`;
    const outs = await Promise.all(Array.from({ length: 12 }, () => new Promise((res) => { let o = ''; const c = spawn('bash', ['-c', body, CTRL], { env: r.env }); c.stdout.on('data', (b) => { o += b; }); c.on('close', () => res(o)); })));
    const all = outs.join('\n'); assert.doesNotMatch(all, /OVERLAP/); assert.equal(all.match(/RAN/g)?.length, 12);
    assert.equal(fs.existsSync(lock), false);
  });
  it('이미 켜짐 → 새로 띄우지 않음', () => {
    assert.match(r.ds('point', 'on').stdout, /^이미 켜져 있음/); assert.equal(r.starts(), 1);
  });
  it('status: 켜짐 · 마지막 사용 · 남은 시간 · 메모리 · 보기만 해서는 경고를 소비하지 않음', () => {
    const now = Math.floor(Date.now() / 1000) + 55 * MIN;
    const o = r.dsEnv({ SIM_DS_NOW: String(now) }, 'status').stdout;
    assert.match(o, /^켜짐 · 55분째/); assert.match(o, /마지막 사용 .*\(55분 전\)/); assert.match(o, /\((4분|5분) 남음\)/); assert.match(o, /메모리 \d+\.\dGB/);
    assert.equal(r.read('state', 'ds', 'watch.json'), '');
  });
  it('off → 프로세스만 내려감 · 기록 그대로 · 두 번째는 이미 꺼져 있음 · 꺼진 동안 재배포가 다시 켜지 않음', async () => {
    r.op(T0, 'POST', '/admin/draft-orders');
    assert.match(r.ds('off').stdout, /^꺼짐 · .* 동안 떠 있었음/);
    assert.equal(await r.up(0), false); assert.equal(await r.up(1), false);
    assert.ok(r.read('home', 'inbox', 'observer', 'http-proxy.jsonl').length > 0);
    assert.match(r.ds('off').stdout, /^이미 꺼져 있음/);
    for (const a of ['--once', '--deploy-now']) assert.match(r.ctrl([a], { SIM_AO_REMOTE_JSON: JSON.stringify(R('d')) }).stdout, /꺼져 있음/);
    assert.equal(r.starts(), 1);
    assert.match(r.ds('status').stdout, /^꺼짐 · .*부터/);
  });
  it('포트를 다른 프로그램이 쓰는 중 → 죽이지 않고 이유를 말함', async () => {
    const other = spawn('node', ['-e', `require('http').createServer((q,s)=>s.end('mine')).listen(${r.ports[0]},'127.0.0.1')`]);
    try {
      await until(() => r.up(0), 5000, '남의 서버');
      const o = r.ds('point', 'on'); assert.equal(o.status, 1); assert.match(o.stdout, new RegExp(`못 켰음 · 포트 ${r.ports[0]} 를 다른 프로그램\\(pid ${other.pid} `));
      assert.equal(await r.up(0), true); assert.equal(r.want(), 'off'); assert.equal(r.starts(), 1);
      assert.match(r.ds('status').stdout, /켜기 실패/);
    } finally { other.kill(); }
    await until(async () => !(await r.up(0)), 5000, '남의 서버 종료');
  });
  it('최신 버전이 안 뜨면 마지막으로 잘 떴던 버전으로 켬', () => {
    fs.writeFileSync(r.f('bad'), '');
    const o = r.dsEnv({ SIM_AO_REMOTE_JSON: JSON.stringify(R('d')) }, 'point', 'on');
    assert.match(o.stdout, /떴음[\s\S]*설계심 aaaaaaa/); assert.equal(r.starts(), 3);
  });
  it('재부팅 뒤(부팅 id 바뀜) = 꺼진 것으로 봄', () => {
    r.dsEnv({ SIM_DS_BOOT_ID: 'boot-2' }, 'status');
    assert.equal(r.want(), 'off'); assert.match(r.read('state', 'ds', 'want'), /reboot/);
    assert.equal(r.ds('off').status, 0);
  });
  it('켜는 도중 off → 멈추고 꺼짐', async () => {
    fs.writeFileSync(r.f('slow'), '25');
    const on = r.bg('point', 'on'); await until(() => r.starts() === 4, 15_000, '기동 시작');
    assert.match(r.ds('off').stdout, /^꺼짐/);
    assert.match((await on).out, /켜는 도중에 꺼졌음/); assert.equal(await r.up(0), false);
    assert.equal(JSON.parse(r.read('state', 'state.json')).failed?.key?.startsWith('aaaaaaa') ?? false, false, '실패로 적지 않음');
    fs.rmSync(r.f('slow'));
  });
  it('tg: 허용된 사람만 실행 · 오타는 안내 · ds 아닌 글은 무시', () => {
    assert.match(r.ds('tg', '--from', '111', ' Ds  Status ').stdout, /^꺼짐/);
    assert.match(r.ds('tg', '--from', '111', 'ds onn').stdout, /ds on \(전부 켜기\) · ds off \(전부 끄기\) · ds status[\s\S]*ds anchor on · ds point on · ds wing on/);
    const before = r.starts(), bad = r.ds('tg', '--from', '222', 'ds on');
    assert.equal(bad.status, 5); assert.equal(bad.stdout, ''); assert.equal(r.starts(), before);
    assert.equal(r.ds('tg', '--from', '111', '안녕').status, 4);
  });
});

describe('컨트롤러(--daemon)와 함께', () => {
  let r;
  // 판단 간격만 줄인다: 45초 안 쓰면 꺼짐 · 30초 전부터 경고 (기계가 바빠도 경고 구간을 건너뛰지 않게 넉넉히)
  before(async () => { r = await rig({ SIM_DS_IDLE_SEC: '45', SIM_DS_WARN_SEC: '30' }); }); after(() => r.close());

  it('새로 시작 = 꺼진 채 · on 은 컨트롤러가 띄움 · 폴링만 계속 오면 경고 1통 → 꺼짐 1통 · 다시 켜지지 않음', async () => {
    r.startDaemon();
    await until(() => r.want() === 'off', 10_000, 'init'); assert.equal(r.starts(), 0);
    const on = r.ds('point', 'on'); assert.equal(on.status, 0, on.stdout);
    const poll = setInterval(() => r.op(Math.floor(Date.now() / 1000), 'GET', '/customer-display/snapshots/active'), 500);
    const poke = setInterval(() => fs.writeFileSync(r.f('state', 'ds', 'req'), ''), 1000); // 1분 잠을 깨워 시험을 빠르게
    try { await until(() => r.read('state', 'ds', 'notify.log').includes('껐어요'), 100_000, '자동 종료'); } finally { clearInterval(poll); clearInterval(poke); }
    const msgs = r.read('state', 'ds', 'notify.log').split('---\n').filter(Boolean);
    assert.equal(msgs.length, 2); assert.match(msgs[0], /뒤\(.*\) 자동으로 꺼져요[\s\S]*ds point on/); assert.match(msgs[1], /껐어요[\s\S]*ds point on/);
    assert.equal(await r.up(1), false); assert.match(r.ds('status').stdout, /자동으로/);
    fs.writeFileSync(r.f('state', 'ds', 'req'), ''); await sleep(7000);
    assert.equal(r.starts(), 1, '꺼진 뒤 컨트롤러가 다시 켜지 않음');
  });
});

// M0-1213-W: 2026-12-13 16:46 실사고 — 텔레그램 세션 PATH 에는 /usr/sbin 이 없어 sysctl 을 못 찾았고, 부팅 id 를 unknown 으로 적었다.
// 컨트롤러(launchd · /usr/sbin 있음)는 진짜 id 와 다르다고 보고 "재부팅됨"으로 꺼 버렸다. 여기서는 SIM_DS_BOOT_ID 로 가리지 않는다.
describe('텔레그램 세션의 PATH 로 부른 ds + 컨트롤러', () => {
  const HOME = os.homedir();
  const TG_PATH = /^START_PATH="\$\{TG_PATH:-(.+)\}"$/m.exec(fs.readFileSync(path.join(SCRIPTS, 'tg-session.sh'), 'utf8'))[1].replaceAll('$HOME', HOME);
  const tg = { PATH: TG_PATH };
  let r;
  before(async () => { r = await rig({ SIM_DS_BOOT_ID: '' }); }); after(() => r.close());

  it('마지막 사용이 1시간 넘은 꺼진 상태에서 on → status → off → on 1바퀴 · 저절로 꺼지지 않음', async () => {
    const old = Math.floor(Date.now() / 1000) - 6 * 3600;
    r.op(old, 'POST', '/admin/draft-orders');
    fs.mkdirSync(r.f('state', 'ds'), { recursive: true });
    fs.writeFileSync(r.f('state', 'ds', 'want'), `off ${old + 3600} ${old} old-boot idle\n`);
    r.startDaemon({ PATH: `${TG_PATH}:/usr/sbin:/sbin` });
    await until(() => r.read('state', 'ds', 'daemon.pid') !== '', 10_000, '컨트롤러 시작');
    const say = (t) => r.dsEnv(tg, 'tg', '--from', '111', t);
    const on = say('ds point on'); assert.equal(on.status, 0, on.stdout); assert.match(on.stdout, /^떴음|^Anchor 도 같이[^\n]*\n떴음/);
    assert.match(say('ds status').stdout, /^켜짐/);
    fs.writeFileSync(r.f('state', 'ds', 'req'), ''); await sleep(7000);   // 컨트롤러가 자동 종료 판단을 1번 돌게
    assert.equal(r.want(), 'on'); assert.equal(await r.up(1), true);
    assert.match(say('ds off').stdout, /^꺼짐/); assert.equal(await r.up(1), false);
    const again = say('ds point on'); assert.equal(again.status, 0, again.stdout); assert.equal(await r.up(1), true);
    assert.equal(r.read('state', 'ds', 'notify.log'), ''); assert.equal(r.starts(), 2);
  });
  it('부팅 id 를 못 읽은 쪽이 있으면 재부팅으로 보지 않음', () => {
    for (const [file, now] of [['unknown', 'boot-1'], ['boot-1', 'unknown']]) {
      const t = Math.floor(Date.now() / 1000);
      fs.writeFileSync(r.f('state', 'ds', 'want'), `on ${t} ${t} ${file} kyu\n`);
      r.dsEnv({ SIM_DS_BOOT_ID: now }, 'status'); assert.equal(r.want(), 'on', `${file} / ${now}`);
    }
  });
});

describe('켜는 도중에 꺼지면 무엇이 껐는지 말함', () => {
  let r; before(async () => { r = await rig(); }); after(() => r.close());
  for (const [by, re] of [['idle', /자동 종료/], ['reboot', /재부팅/]]) it(by, async () => {
    fs.writeFileSync(r.f('slow'), '25'); const n = r.starts();
    const on = r.bg('point', 'on'); await until(() => r.starts() === n + 1, 15_000, '기동 시작');
    fs.writeFileSync(r.f('state', 'ds', 'want'), `off ${Math.floor(Date.now() / 1000)} 0 boot-1 ${by}\n`);
    const { code, out } = await on; r.ds('off');
    assert.equal(code, 1); assert.match(out, re); assert.doesNotMatch(out, /ds off/);
  });
});

describe('컨트롤러가 새 버전으로 바뀌는 순간', () => {
  let r; before(async () => { r = await rig(); }); after(() => r.close());
  it('떠 있던 서버는 끄지 않고 켜짐으로 이어받음', async () => {
    assert.match(r.ctrl(['--once']).stdout, /✓ live = 슬롯 A/);
    assert.equal(r.read('state', 'ds', 'want'), '');
    r.startDaemon();
    await until(() => r.want() === 'on', 10_000, '이어받기');
    assert.equal(await r.up(1), true); assert.equal(r.starts(), 1);
  });
});
