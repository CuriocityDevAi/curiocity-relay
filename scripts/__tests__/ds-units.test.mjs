// M2-1219-DE: ds on|off · ds anchor|point|wing on|off · status · 옛 이름 안내 — 명령마다 무엇이 켜져 있나.
//   실행: node --test scripts/__tests__/ds-units.test.mjs
//   가짜 슬롯(SIM_LANES 를 진짜 serve 처럼 /sim-config.json 으로 답함) · 가짜 sim-up · 임시 폴더 · 문자는 파일로만. 상시 설계심 · 봇 무접촉.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseCommand } from '../ds-core.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.dirname(SCRIPTS);
const DS = path.join(SCRIPTS, 'ds.sh'), CTRL = path.join(SCRIPTS, 'sim-always-on.sh');
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const until = async (f, ms = 40_000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 100))) if (await f()) return true; return false; };

// 서버 하나: 어느 칸이 꺼져 있는지 진짜 serve 와 같은 모양으로 답한다
const SERVER = `import http from 'node:http'; const all = process.env.ALL.split(','), on = (process.env.SIM_LANES || process.env.ALL).split(',');
for (const p of process.argv.slice(2)) http.createServer((q, s) => s.end(q.url === '/sim-config.json' ? JSON.stringify({ off_lanes: all.filter((l) => !on.includes(l)) }) : 'ok')).listen(+p, '127.0.0.1');`;
// 가짜 sim-up: 켜면 current.json 을 적고 서버를 남긴다 · 부른 것과 물려받은 env 를 calls 에
const UP = `import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const d = process.env.FAKE_DIR, home = process.env.SIM_UP_HOME, now = path.join(home, 'current.json'), a = process.argv.slice(2), [app, act] = a.length > 1 ? a : [null, a[0]];
fs.appendFileSync(path.join(d, 'calls'), JSON.stringify({ a: a.join(' '), lanes: process.env.SIM_LANES ?? null, free: process.env.SIM_BOOT_FREE_MB ?? null }) + '\\n');
let c = null; try { c = JSON.parse(fs.readFileSync(now, 'utf8')); } catch {}
const URL = 'https://air.example.ts.net/', PW = '\\n관리 화면 비밀번호: MARKER-PW', wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (act === 'status') console.log(c ? c.app + ' 켜짐 · 3분째 · ' + URL + '\\n마지막 사용 10:00' + PW : '꺼짐');
else if (act === 'off') { if (c?.app === app) { process.kill(c.pid); fs.rmSync(now); console.log('꺼짐 · 3분 동안 떠 있었음'); } else console.log('이미 꺼져 있음'); }
else if (c && c.app !== app) { console.log('✗ 지금 ' + c.app + ' 이(가) 켜져 있어요. 먼저 끄세요: ds ' + c.app + ' off'); process.exitCode = 5; }
else if (c) console.log('이미 켜져 있음 · 3분째 · ' + URL + '\\n지금부터 다시' + PW);
else {
  console.log('켜는 중… (몇 분)'); while (fs.existsSync(path.join(d, 'hold'))) await wait(50);
  const p = spawn(process.execPath, [path.join(d, 'srv.mjs'), process.env.UP_PORT], { detached: true, stdio: 'ignore', env: { ...process.env, ALL: app === 'one-shop' ? 'pos,wing-shop,cd,wing-bank,wing-admin' : 'wing-shop' } }); p.unref();
  await wait(400); fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(now, JSON.stringify({ app, pid: p.pid, born: 'b', port: Number(process.env.UP_PORT), ...(process.env.SIM_UP_HUB ? { hub: true } : {}) }));
  console.log('떴음 · ' + URL + '\\n걸린 시간 3분 · 끄기: ds ' + app + ' off' + PW);
}`;

async function rig(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-units-')), at = (...p) => path.join(dir, ...p);
  const ports = []; while (ports.length < 5) { const p = await freePort(); if (!ports.includes(p)) ports.push(p); }
  fs.writeFileSync(at('srv.mjs'), SERVER); fs.writeFileSync(at('up.mjs'), UP); fs.writeFileSync(at('access.json'), JSON.stringify({ allowFrom: ['111'] }));
  fs.writeFileSync(at('slot.sh'), `#!/bin/bash\nwhile [ $# -gt 0 ]; do case "$1" in --sp-port) SP=$2;; --sim-port) SIM=$2;; esac; shift; done\necho "\${SIM_LANES:-}" >> "${at('slots')}"\nALL=pos,cd exec node "${at('srv.mjs')}" "$SP" "$SIM"\n`);
  const env = { ...process.env, FAKE_DIR: dir, UP_PORT: String(ports[4]), SIM_DS_UP: at('up.mjs'), SIM_UP_HOME: at('up'), SIM_AO_HOME: at('home'), SIM_AO_STATE: at('state'),
    SIM_AO_A_SP: String(ports[0]), SIM_AO_A_SIM: String(ports[1]), SIM_AO_B_SP: String(ports[2]), SIM_AO_B_SIM: String(ports[3]), SIM_AO_SLOT_CMD: at('slot.sh'), SIM_AO_RELAY_DIR: dir, SIM_AO_TAILSCALE: 'off',
    SIM_AO_RUNNER_STATE: at('none'), SIM_AO_MEM_FREE: '80', SIM_AO_HEALTH_TIMEOUT: '30', SIM_AO_STOP_WAIT: '5', SIM_AO_REMOTE_JSON: JSON.stringify({ relay: 'a'.repeat(40), storeport: 'b'.repeat(40), fork: 'c'.repeat(40) }),
    SIM_DS_NOTIFY: 'off', SIM_DS_BOOT_ID: 'boot-1', SIM_DS_ACCESS: at('access.json'), SIM_DS_FREE_MB: '9000', ...extra };
  for (const k of ['SIM_LANES', 'SIM_DS_TG', 'SIM_BOOT_FREE_MB', 'HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) delete env[k]; // 허브 안에서 돌려도 같은 결과
  const read = (...p) => { try { return fs.readFileSync(at(...p), 'utf8'); } catch { return ''; } };
  const as = (mark, ...a) => new Promise((r) => { const p = spawn('bash', [DS, ...a], { env: { ...env, ...mark } }); let out = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; }); p.on('close', (code) => r({ code, out: out.replace(/^.*child setpgid .*\n/gm, '') })); }); // 바쁠 때 bash 가 stderr 에 내는 경고는 ds 의 말이 아니다
  const ds = (...a) => as({}, ...a);
  // 지금 켜져 있는 이름들 — ds status 의 이름 줄에서
  const on = async () => { const { out } = await ds('status'); return ['Anchor', 'Point', 'Wing'].filter((n) => new RegExp(`^${n} 켜짐 · https?://`, 'm').test(out)).join(' '); };
  return { dir, at, env, ds, as, on, want: () => read('state', 'ds', 'want').trim(), tg: (t, from = '111') => ds('tg', '--from', from, t), slots: () => read('slots').split('\n').slice(0, -1),
    calls: () => read('calls').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)), ons: () => read('calls').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((c) => c.a.endsWith(' on')),
    sent: () => read('state', 'ds', 'notify.log').split('\n---\n').filter(Boolean), waits: () => fs.existsSync(at('state/ds/app-units.wait')) || fs.existsSync(at('state/ds/app-wing.wait')),
    close: () => { fs.rmSync(at('hold'), { force: true }); spawnSync('bash', [DS, 'off'], { env }); spawnSync('bash', [CTRL, '--stop'], { env }); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
}
const withRig = (fn, extra) => async () => { const r = await rig(extra); try { await fn(r); } finally { r.close(); } };

describe('이름 해석', () => {
  it('새 이름 · 옛 이름 · 열쇠는 그대로 거절', () => {
    for (const [t, want] of [['ds on', 'all-on'], ['ds off', 'all-off'], ['DS Anchor ON.', 'unit-on anchor'], ['ds point off', 'unit-off point'], ['ds wing on', 'unit-on wing'], ['ds wing status', 'unit-status wing'],
      ['ds pos on', 'renamed anchor'], ['ds pos', 'renamed anchor'], ['ds customer off', 'renamed point'], ['ds pos key x', 'app-key'], ['ds care on', 'app-on care'], ['ds store on', 'app-on store']]) assert.equal(parseCommand(t), want, t);
    for (const t of ['ds anchor', 'ds anchor onn', 'ds point on now']) assert.equal(parseCommand(t), 'help', t);
  });
  it('이름이 가리키는 칸이 앱 설정에 진짜로 있다', () => {
    const ids = (a) => JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps', a, 'sim.config.json'), 'utf8')).apps.map((x) => x.id), sh = fs.readFileSync(DS, 'utf8');
    assert.deepEqual(ids('meros-pos-cd').sort(), ['cd', 'pos']);
    assert.deepEqual(/STORE_NO_POINT="([^"]+)"/.exec(sh)[1].split(',').sort(), [...ids('meros-pos-cd'), ...ids('wing')].filter((x) => x !== 'cd').sort());
  });
});

describe('명령마다 무엇이 켜지나 (터미널)', { concurrency: 3 }, () => {
  it('anchor on = Anchor 만 · point on = 짝까지 · point off = Point 만 · anchor off = 다 꺼짐', withRig(async (r) => {
    let o = await r.ds('anchor', 'on'); assert.equal(o.code, 0, o.out); assert.match(o.out, /^떴음/); assert.equal(await r.on(), 'Anchor');
    o = await r.ds('point', 'on'); assert.equal(o.code, 0, o.out); assert.match(o.out, /시험 주문은 처음부터/); assert.equal(await r.on(), 'Anchor Point');
    assert.match((await r.ds('anchor', 'on')).out, /^이미 켜져 있음/); assert.equal(await r.on(), 'Anchor Point', '이미 켜진 것을 켜도 Point 가 안 꺼진다');
    o = await r.ds('point', 'off'); assert.equal(o.code, 0, o.out); assert.equal(await r.on(), 'Anchor');
    assert.match((await r.ds('point', 'off')).out, /^Point 은\(는\) 이미 꺼져 있음 · 켜져 있는 것: Anchor/);
    assert.deepEqual(r.slots(), ['pos', 'pos,cd', 'pos']);
    o = await r.ds('wing', 'on'); assert.equal(o.code, 5); assert.match(o.out, /ds on .*ds off/); assert.equal(await r.on(), 'Anchor');
    await r.ds('anchor', 'off'); assert.equal(await r.on(), ''); assert.deepEqual(r.calls(), [], 'Wing 쪽은 부르지 않았다');
  }));
  it('꺼진 데서 point on = Anchor 도 · on = 전부로 바뀜 · off = 전부 꺼짐', withRig(async (r) => {
    let o = await r.ds('point', 'on'); assert.match(o.out, /^Anchor 도 같이 켜요/); assert.equal(await r.on(), 'Anchor Point');
    o = await r.ds('on'); assert.equal(o.code, 0, o.out); assert.equal(await r.on(), 'Anchor Point Wing');
    assert.match(o.out, /상담봇은 아직 여기에 없어요/); assert.match(o.out, /끄기: ds off/); assert.doesNotMatch(o.out, /남은 메모리/);
    assert.deepEqual(r.ons(), [{ a: 'one-shop on', lanes: null, free: null }], '전부 = 칸을 가리지 않는다');
    assert.match((await r.ds('on')).out, /^이미 켜져 있음/);
    await r.ds('off'); assert.equal(await r.on(), ''); assert.match((await r.ds('off')).out, /^이미 꺼져 있음/);
  }));
  it('전부 켜진 데서 하나씩 끄기: point → Anchor·Wing · wing → Anchor · 다시 전부에서 anchor → Wing 만', withRig(async (r) => {
    await r.ds('on'); await r.ds('point', 'off'); assert.equal(await r.on(), 'Anchor Wing');
    await r.ds('wing', 'off'); assert.equal(await r.on(), 'Anchor'); assert.deepEqual(r.slots(), ['pos']);
    await r.ds('on'); const o = await r.ds('anchor', 'off'); assert.match(o.out, /^Point 도 같이 꺼요/); assert.equal(await r.on(), 'Wing');
    assert.equal(r.ons().at(-1).lanes, null);
  }));
  it('wing on = Wing 만 · 그때 anchor · point on 은 안내 · 다른 앱이 켜져 있으면 끄라는 말', withRig(async (r) => {
    await r.ds('wing', 'on'); assert.equal(await r.on(), 'Wing');
    for (const u of ['anchor', 'point']) { const o = await r.ds(u, 'on'); assert.equal(o.code, 5); assert.match(o.out, /ds on .*ds wing off/); }
    await r.ds('wing', 'off'); assert.equal(await r.on(), ''); assert.deepEqual(r.slots(), []);
    await r.ds('app', 'on', 'care'); const o = await r.ds('anchor', 'on'); assert.equal(o.code, 5, o.out); assert.match(o.out, /먼저 끄세요: ds care off/); assert.deepEqual(r.slots(), []);
    await r.ds('app', 'off', 'care');
  }));
  it('메모리가 모자라면 한 줄 알리고 계속 켠다', withRig(async (r) => {
    const o = await r.ds('on'); assert.equal(o.code, 0, o.out); assert.match(o.out, /^⚠ 남은 메모리 900MB · 보통 \d+MB/); assert.equal(await r.on(), 'Anchor Point Wing');
    assert.ok(Number(r.ons()[0].free) >= 2500, '띄우는 쪽의 멈춤 검사를 넘긴다');
  }, { SIM_DS_FREE_MB: '900' }));
  it('옛 이름 = 한 줄 안내 · 아무것도 안 켠다', withRig(async (r) => {
    for (const go of [(t) => r.tg(`ds ${t}`), (t) => r.ds(...t.split(' '))]) for (const [t, now] of [['pos on', 'anchor'], ['customer off', 'point']]) {
      const o = await go(t); assert.equal(o.code, 2); assert.match(o.out, new RegExp(`^이름이 바뀌었어요 [^\\n]*ds ${now} on · ds ${now} off\\n$`));
    }
    assert.deepEqual(r.calls(), []); assert.deepEqual(r.slots(), []);
  }));
});

describe('텔레그램', { concurrency: 3 }, () => {
  it('ds on: 바로 "켜는 중"과 메모리 안내 · 다 뜨면 문자 1통 · 비밀번호는 글에 없음(값 말풍선으로만)', withRig(async (r) => {
    fs.writeFileSync(r.at('hold'), ''); const o = await r.tg('ds on');
    assert.equal(o.code, 0, o.out); assert.match(o.out, /^⚠ 남은 메모리 900MB[^\n]*\n켜는 중…[^\n]*ds off\n$/);
    assert.match((await r.tg('ds on')).out, /^이미 켜는 중/); fs.rmSync(r.at('hold'));
    assert.ok(await until(() => r.sent().length && !r.waits())); assert.equal(r.sent().length, 1); assert.match(r.sent()[0], /^떴음 · https:/);
    const st = await r.tg('ds status'); assert.match(st.out, /^Anchor 켜짐 · https:.*\nPoint 켜짐 · https:.*\nWing 켜짐 · https:/m);
    assert.doesNotMatch(o.out + st.out + r.sent().join(), /MARKER-PW/);
    assert.match((await r.tg('ds off')).out, /^꺼짐/); assert.equal(await r.on(), '');
  }, { SIM_DS_FREE_MB: '900', SIM_DS_APP_SOON: '2' }));
  it('ds anchor on 도중 ds off = 꺼진 채로 끝 · 실패 문자 없음 · 허용 밖은 아무 일 없음', withRig(async (r) => {
    assert.equal((await r.tg('ds anchor on', '222')).code, 5); assert.deepEqual(r.slots(), []);
    fs.writeFileSync(r.at('slot.sh'), fs.readFileSync(r.at('slot.sh'), 'utf8').replace('ALL=pos,cd exec', 'sleep 20; ALL=pos,cd exec'));
    assert.match((await r.tg('ds anchor on')).out, /^켜는 중/); assert.match((await r.tg('ds anchor off')).out, /^아직 켜는 중/);
    assert.match((await r.tg('ds off')).out, /^꺼짐|^이미 꺼져/); assert.ok(await until(() => !r.waits()));
    assert.equal(await r.on(), ''); assert.deepEqual(r.sent(), []);
  }, { SIM_DS_APP_SOON: '2' }));
});

// R0-1219-FI: 허브 × 사람 × on/off. 거절 = 종료 5 · 한 줄 · 켜진 것과 그 프로세스가 그대로.
describe('허브는 사람이 켠 것을 내리지 못한다', { concurrency: 3 }, () => {
  const HUB = { HUB_RUNNER_HUB: 'm0' }, SSH = { SIM_UP_HUB: '1' }, tg = (t) => ['tg', '--from', '111', t], NO = /^✗ 사람이 켠 것이라 허브는 내리지 않아요[^\n]*\n$/;
  const alive = (r) => r.slots().length + ' ' + r.calls().filter((c) => / (on|off)$/.test(c.a)).length;
  const refused = async (r, mark, args, names) => { const was = alive(r), o = await r.as(mark, ...args); assert.equal(o.code, 5, `${args}: ${o.out}`); assert.match(o.out, NO); assert.equal(await r.on(), names, `${args}`); assert.equal(alive(r), was, `${args}: 내리거나 새로 띄우지 않았다`); };
  it('사람의 Anchor · Point: 허브의 끄기 · 바꾸기는 거절, 켜기는 그대로 · 사람은 끈다', withRig(async (r) => {
    await r.ds('point', 'on');
    for (const a of [['on'], ['off'], ['anchor', 'off'], ['point', 'off'], tg('ds on'), tg('ds off'), tg('ds point off')]) await refused(r, HUB, a, 'Anchor Point');
    await refused(r, SSH, ['off'], 'Anchor Point');
    assert.equal((await r.as(HUB, 'anchor', 'on')).code, 0); assert.match(r.want(), / kyu$/, '허브가 또 켜도 사람 것으로 남는다');
    await refused(r, HUB, ['off'], 'Anchor Point');
    assert.equal((await r.ds('point', 'off')).code, 0); assert.equal(await r.on(), 'Anchor');
    assert.equal((await r.ds('off')).code, 0); assert.equal(await r.on(), '');
  }));
  it('사람의 Wing · 전부: 허브의 끄기 · 바꾸기는 거절 · 사람은 끈다', withRig(async (r) => {
    await r.ds('wing', 'on');
    for (const a of [['on'], ['off'], ['wing', 'off'], tg('ds on'), tg('ds off')]) await refused(r, HUB, a, 'Wing');
    assert.equal((await r.ds('on')).code, 0); assert.equal(await r.on(), 'Anchor Point Wing');
    for (const a of [['off'], ['wing', 'off'], ['point', 'off'], ['anchor', 'off'], tg('ds wing off')]) await refused(r, HUB, a, 'Anchor Point Wing');
    assert.equal((await r.as(HUB, 'on')).code, 0); assert.equal((await r.tg('ds off')).code, 0); assert.equal(await r.on(), '');
  }));
  it('허브가 켠 것: 허브도 사람도 바꾸고 끈다 · 사람이 또 켠 뒤에는 사람 것', withRig(async (r) => {
    await r.as(HUB, 'anchor', 'on'); assert.match(r.want(), / hub$/);
    assert.equal((await r.as(HUB, 'on')).code, 0); assert.equal(await r.on(), 'Anchor Point Wing');
    assert.equal((await r.as(HUB, 'off')).code, 0); assert.equal(await r.on(), '');
    await r.as(HUB, 'anchor', 'on'); assert.equal((await r.ds('off')).code, 0); assert.equal(await r.on(), '');
    await r.as(HUB, 'anchor', 'on'); assert.match((await r.ds('anchor', 'on')).out, /^이미 켜져 있음/);
    await refused(r, HUB, ['off'], 'Anchor');
  }));
  it('사람이 텔레그램으로 켜는 중(아직 기록 없음)에도 허브는 못 끈다 · 허브가 켜는 중이면 사람 것으로 바뀐다', withRig(async (r) => {
    fs.writeFileSync(r.at('hold'), ''); await r.tg('ds on');
    for (const a of [['off'], ['on'], ['wing', 'on'], tg('ds off')]) { const o = await r.as(HUB, ...a); assert.equal(o.code, 5, `${a}: ${o.out}`); assert.match(o.out, NO); }
    fs.rmSync(r.at('hold')); assert.ok(await until(() => !r.waits())); assert.equal(await r.on(), 'Anchor Point Wing');
    await r.ds('off'); await r.as(HUB, ...tg('ds anchor on'));
    if (r.waits()) assert.doesNotMatch((await r.tg('ds anchor on')).out, /^이미 켜는 중/); else await r.ds('anchor', 'on');
    assert.ok(await until(() => !r.waits())); assert.match(r.want(), /^on .* kyu$/);
  }, { SIM_DS_APP_SOON: '1' }));
  it('자동 끄기: 사람 것도 허브 것도 안 쓰면 꺼진다', withRig(async (r) => {
    for (const mark of [{}, HUB]) {
      await r.as(mark, 'anchor', 'on'); assert.equal(await r.on(), 'Anchor');
      const [w, , since, boot, by] = r.want().split(' '); fs.writeFileSync(r.at('state/ds/want'), `${w} 1000 ${since} ${boot} ${by}\n`);
      const o = spawnSync('bash', ['-c', `SIM_AO_SOURCE_ONLY=1 source "${CTRL}"; ds_idle_check`, CTRL], { env: { ...r.env, ...mark, SIM_DS_IDLE_SEC: '1', SIM_DS_WARN_SEC: '0' }, encoding: 'utf8' });
      assert.equal(await r.on(), '', o.stdout + o.stderr); assert.match(r.want(), /^off .* idle$/);
    }
  }));
});
