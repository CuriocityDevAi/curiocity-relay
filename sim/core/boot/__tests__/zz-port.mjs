// R0-1219-AV: scripts/sim-up.mjs — 이름만 받아 켜고 · 보고 · 끈다. 임시 자리 · 빈 포트 · 채널 꺼짐 (상시 설계심 · 문 · 진짜 기록 무접촉)
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { UNKNOWN } from '../run.mjs';
import { byHand, doorClosed, doorOf, fullName, laneUrl, lastUseIn, startable } from '../../../../scripts/sim-up.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), UP = path.join(ROOT, 'scripts/sim-up.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-up-'));
const homes = [];
after(async () => { await Promise.all(homes.map(async (h) => { for (const a of fs.readdirSync(h.env.SIM_UP_APPS)) await h.run(a, 'off'); })); fs.rmSync(tmp, { recursive: true, force: true }); });
// 백엔드 포트는 짝 포트(+20000)까지 잡으므로 그 아래에서 고른다.
const freePort = async () => { for (;;) { const p = 20000 + Math.floor(Math.random() * 12000); if (await new Promise((r) => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(p, '127.0.0.1', () => s.close(() => r(true))); })) return p; } };
const until = async (f, ms = 20_000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 100))) if (await f()) return true; return false; };
const gone = (port) => until(() => fetch(`http://127.0.0.1:${port}/`).then(() => false, () => true));

/** 지어낸 앱 하나(레인 3개)를 둔 임시 자리. 앱 서버는 어느 길에나 답한다. */
async function place({ apps = ['app-a'], screen = 200, sick = path.join(tmp, 'none'), show = null, ...more } = {}) {
  const home = fs.mkdtempSync(path.join(tmp, 'h-')), dir = path.join(home, 'apps'), port = await freePort();
  for (const id of apps) {
    const back = await freePort(), lanes = ['one', 'two', 'three'], side = path.join(home, `${id}-side.json`);
    fs.mkdirSync(path.join(dir, id), { recursive: true });
    if (show) fs.writeFileSync(side, JSON.stringify({ show }));
    fs.writeFileSync(path.join(dir, id, 'server.mjs'), `import http from 'node:http'; import fs from 'node:fs'; http.createServer((q, s) => { s.writeHead(q.url === '/health' && fs.existsSync(${JSON.stringify(sick)}) ? 500 : q.url.startsWith('/three') ? ${screen} : 200, { 'content-type': 'text/html' }); s.end('<p>hi</p>'); }).listen(process.env.PORT, '127.0.0.1', () => console.log('READY ' + process.env.PORT));`);
    fs.writeFileSync(path.join(dir, id, 'sim.config.json'), JSON.stringify({ id, title: `지어낸 ${id}`, apps: lanes.map((l) => ({ id: l, label: l, externalUrl: `/${l}`, size: { w: 300, h: 300 }, presets: [] })), intercept: [] }));
    fs.writeFileSync(path.join(dir, id, 'manifest.json'), JSON.stringify({
      contract: 'sim-adapter/3', id, lanes: [], backends: [{ name: 'web', port_default: back, health: { path: '/health' }, proxy_prefixes: lanes.map((l) => `/${l}`) }],
      boot: { steps: [{ name: 'web', backend: 'web', cmd: `node ${path.join(dir, id, 'server.mjs')}`, env: { PORT: '${port}' }, ready_signal: 'READY ${port}', ready_timeout_sec: 20, ...(show ? { sidecars: [{ name: 'side', path: side }] } : {}) }] },
    }));
  }
  const env = { ...process.env, SIM_UP_HOME: path.join(home, 'up'), SIM_UP_APPS: dir, SIM_UP_PORT: String(port), SIM_AO_STATE: path.join(home, 'ao'), SIM_AO_HOME: home, SIM_BOOT_ALWAYS_ON: '', SIM_CHANNEL: 'off', SIM_UP_TICK_SEC: '0.3', ...more };
  const run = (...args) => new Promise((r) => { const p = spawn('node', [UP, ...args], { env }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('close', (code) => r({ code, out })); });
  const h = { env, run, port, dir, now: () => JSON.parse(fs.readFileSync(path.join(env.SIM_UP_HOME, 'current.json'), 'utf8')) };
  homes.push(h);
  return h;
}

const edit = (f, change) => { const v = JSON.parse(fs.readFileSync(f, 'utf8')); change(v); fs.writeFileSync(f, JSON.stringify(v)); };
async function paidPlace(id = 'app-a') {
  const h = await place({ apps: [id], SIM_BOOT_FREE_MB: '9000', SIM_BOOT_ALWAYS_ON: '1', SIM_BOOT_BY_HAND: '1' }), home = path.dirname(h.dir), app = path.join(h.dir, id), key = path.join(home, 'made-up-key'), bin = path.join(home, 'ts');
  fs.writeFileSync(key, 'made-up', { mode: 0o600 });
  fs.writeFileSync(bin, `#!/bin/sh\necho '${JSON.stringify({ Web: { 'air.example.ts.net:443': { Handlers: { '/': { Proxy: `http://127.0.0.1:${h.port}` } } } } })}'\n`, { mode: 0o755 });
  Object.assign(h.env, { HOME: home, SIM_UP_TS_BIN: bin });
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) delete h.env[k];
  fs.appendFileSync(path.join(app, 'server.mjs'), `\nconsole.log('AI: ' + (process.env.KEY_FILE && fs.existsSync(process.env.KEY_FILE) ? '진짜' : '가짜'));`);
  const side = `\${HOME}/.hub-runner/sim-boot/${id}.json`;
  edit(path.join(app, 'manifest.json'), (m) => { const s = m.boot.steps[0]; delete s.cmd; delete s.env; s.recipe = 'boot.json'; s.sidecars = [{ name: 'side', path: side }]; });
  const { port_default } = JSON.parse(fs.readFileSync(path.join(app, 'manifest.json'), 'utf8')).backends[0];
  fs.writeFileSync(path.join(app, 'boot.json'), JSON.stringify({
    ports: { web: port_default }, env: { web: { PORT: '${port.web}' }, paid: { KEY_FILE: key } },
    steps: [{ name: 'web', env: ['web'], by_hand: ['paid'], capture: { ai: '^AI: (.+)$' }, serve: ['node', '${app_dir}/server.mjs'], ready: { url: 'http://127.0.0.1:${port.web}/health' } }],
    sidecar: { path: side, data: { by_hand: '${by_hand}', show: [{ label: 'AI', value: '${ai}' }] } },
  }));
  return { ...h, home, byHandNow: () => JSON.parse(fs.readFileSync(path.join(home, '.hub-runner/sim-boot', `${id}.json`), 'utf8')).by_hand };
}


test('짝 포트를 남이 쥐고 있을 때', { timeout: 100_000 }, async () => {
  const UNIT='wing', tg=(t)=>['tg','--from','111',t], HUB={HUB_RUNNER_HUB:'m0'};
  await Promise.all([['사람 터미널',null,[UNIT,'on']],['사람 텔레그램',null,tg('ds wing on')],['허브 터미널 > 사람 텔레그램',[UNIT,'on'],tg('ds wing on')],['허브 텔레그램 > 사람 텔레그램',tg('ds wing on'),tg('ds wing on')],['허브 터미널 > 사람 터미널',[UNIT,'on'],[UNIT,'on']]].map(async ([what,hubWay,way])=>{
    const h=await paidPlace(UNIT), access=path.join(h.home,'access.json'); fs.writeFileSync(access, JSON.stringify({allowFrom:['111']}));
    Object.assign(h.env,{SIM_UP_PORT:'',SIM_AO_TAILSCALE:'off',SIM_DS_ACCESS:access,SIM_DS_NOTIFY:'off',SIM_DS_APP_SOON:'30'});
    const back=JSON.parse(fs.readFileSync(path.join(h.dir,UNIT,'manifest.json'))).backends[0].port_default, block=net.createServer().listen(back+20000,'127.0.0.1'); await new Promise((r)=>block.once('listening',r));
    const ds=(mark,...a)=>new Promise((r)=>{const p=spawn('bash',[path.join(ROOT,'scripts/ds.sh'),...a],{env:{...h.env,...mark}});let out='';for(const x of [p.stdout,p.stderr])x.on('data',(d)=>{out+=d;});p.on('close',(code)=>r({code,out}));});
    const hub=hubWay&&ds(HUB,...hubWay); if(hub) await new Promise((r)=>setTimeout(r,300));
    const o=await ds({},...way); const d=path.join(h.env.SIM_AO_STATE,'ds');
    await until(()=>{try{return !fs.readdirSync(d).some((n)=>n.endsWith('.wait'));}catch{return true;}},40000);
    await new Promise((r)=>setTimeout(r,5000)); let n='(문자 없음)';try{n=fs.readFileSync(path.join(d,'notify.log'),'utf8');}catch{}
    console.log('### '+what+'\n답('+o.code+'): '+o.out.trim()+'\n문자: '+n.trim()+(hub?'\n허브 답: '+JSON.stringify(await hub):'')); block.close();
  }));
});