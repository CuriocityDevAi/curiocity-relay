// M3-1219-AF · front 칸을 적은 모든 어댑터를 그 설정 그대로 띄워 본다(뒤 서버만 가짜). 어댑터가 늘면 저절로 같이 돈다.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { crossCheck, validate } from '../../../../docs/plans/sim-contract-v3/check.mjs';
import { expand, loadAdapterManifest, planBoot } from '../../replay/adapter-manifest.mjs';
import { createFront, resolveFront } from '../front.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'sim/apps');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const apps = fs.readdirSync(APPS).map((d) => path.join(APPS, d)).filter((d) => fs.existsSync(path.join(d, 'manifest.json')) && read(path.join(d, 'manifest.json')).front);

const servers = [], children = [], dirs = [];
after(() => {
  for (const c of children) c.kill('SIGKILL');
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
});
const listen = (s) => new Promise((ok) => { servers.push(s); s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${s.address().port}`)); });
const freePort = async () => { const s = http.createServer(); const { port } = new URL(await listen(s)); await new Promise((ok) => { s.close(ok); }); return port; };
const get = async (url) => { const r = await fetch(url, { redirect: 'manual' }); return { status: r.status, headers: r.headers, text: await r.text() }; };
const until = (child, mark) => new Promise((ok, no) => { let log = ''; child.stdout.on('data', (d) => { log += d; if (log.includes(mark)) ok(); }); child.on('exit', (c) => no(new Error(`끝남 ${c}\n${log}`))); });

test('front 를 적은 어댑터가 있다', () => assert.ok(apps.length > 0));

for (const dir of apps) {
  const manifest = read(path.join(dir, 'manifest.json')), config = read(path.join(dir, 'sim.config.json')), id = manifest.id;
  const step = manifest.boot.steps.find((s) => s.backend === manifest.front.backend);

  test(`${id} · 설정이 약속(정본 · 초안 스키마)을 지키고 셸 설정과 레인이 같다`, () => {
    for (const f of ['specs/sim/manifest.schema.json', 'docs/plans/sim-contract-v3/manifest.v3.schema.json']) assert.deepEqual(validate(read(path.join(ROOT, f)), manifest), [], f);
    const webs = manifest.lanes.filter((l) => l.kind === 'web');
    assert.deepEqual(crossCheck({ manifest, config: { ...config, lanes: Object.fromEntries(config.apps.map((l) => [l.id, {}])) } }), []);
    assert.deepEqual(webs.map((l) => [l.id, l.label, l.web.url, l.web.viewport.w, l.web.viewport.h]), config.apps.map((l) => [l.id, l.label, l.externalUrl, l.size.w, l.size.h]));
    const yaml = fs.readFileSync(path.join(dir, 'manifest.yaml'), 'utf8');
    assert.deepEqual([...yaml.matchAll(/^  - id: (\S+)\n.*\n    label: "(.+)"$/gm)].map((m) => [m[1], m[2]]), webs.map((l) => [l.id, l.label]));
    assert.ok(yaml.includes(manifest.boot.steps[0].recipe ?? manifest.boot.steps[0].cmd));
  });

  test(`${id} · 앞단은 마지막에 뜨고, 적힌 시작 명령이 그대로 뜬다`, { timeout: 20_000 }, async () => {
    assert.equal(planBoot(loadAdapterManifest(dir)).steps.at(-1).backend, manifest.front.backend);
    const port = await freePort(), vars = { port, repo: ROOT, HOME: os.homedir() };
    const [cmd, ...args] = expand(step.cmd, vars).split(/\s+/);
    const p = spawn(cmd, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
    children.push(p);
    await until(p, expand(step.ready_signal, vars));
    p.removeAllListeners('exit');
    const gone = new Promise((ok) => p.on('exit', ok));
    p.kill('SIGTERM');
    assert.equal(await gone, 0);
  });

  test(`${id} · 진짜 설계심 코어 뒤에서: 네 가지가 설정대로 된다`, { timeout: 60_000 }, async () => {
    const plan = resolveFront(manifest, {}), seen = [];
    const fake = (name) => listen(http.createServer((req, res) => {
      seen.push([name, req.url]);
      if (req.url.endsWith('/go')) { res.writeHead(307, { location: `http://localhost:${req.socket.localPort}/next` }); return res.end(); }
      const js = /\/baked-(\d+)\.js$/.exec(req.url);
      if (js) { res.writeHead(200, { 'content-type': plan.rewrite[js[1]].types[0] }); return res.end(`at("${plan.rewrite[js[1]].from}/x")`); }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end('<html><head></head><body>화면</body></html>');
    }));
    const upstream = await fake('upstream');
    const routes = await Promise.all(plan.routes.map(async (r) => ({ ...r, to: await fake(r.prefix) })));
    const front = await listen(createFront({ ...plan, upstream, routes }));
    const others = await Promise.all(manifest.backends.filter((b) => b.name !== manifest.front.backend).map(async (b) => ({ ...b, at: await fake(b.name) })));

    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-front-'));
    dirs.push(out);
    const simPort = await freePort();
    const own = manifest.backends.find((b) => b.name === manifest.front.backend);
    const env = {
      ...process.env, SIM_APP_DIR: dir, SIM_PORT: simPort, SIM_CHANNEL: 'off', HOME: out,
      SIM_OUT: path.join(out, 'out'), SIM_INBOX: path.join(out, 'inbox'), SIM_STORE_DIR: path.join(out, 'store'),
      [own.port_env]: new URL(front).port, ...Object.fromEntries(others.map((b) => [b.port_env, new URL(b.at).port])),
    };
    execFileSync('node', ['sim/core/build/assemble.mjs', dir], { cwd: ROOT, env, stdio: 'pipe' });
    const sim = spawn('node', ['sim/core/build/serve.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'inherit'] });
    children.push(sim);
    await until(sim, '[serve] shell:');
    const url = `http://127.0.0.1:${simPort}`;

    for (const l of plan.lanes) {
      const r = await get(url + l.path);
      assert.equal(r.status, 200, l.id);
      if (plan.bridge) assert.ok(r.text.includes(`data-app="${l.id}"`), l.id);
      assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow', '시험용 화면은 검색에 안 잡혀야 한다');
      for (const [k, v] of Object.entries(plan.headers)) assert.equal(r.headers.get(k), v);
    }
    for (const f of ['/bridge.js', '/vendor/html-to-image.js']) assert.equal((await get(url + f)).status, 200, f);
    const [first] = plan.lanes;
    for (const [i, r] of plan.rewrite.entries()) {
      const { text } = await get(`${url}${first.path}/baked-${i}.js`);
      assert.equal(text, r.to === 'page_origin' ? 'at((globalThis.location.origin+"/x"))' : `at("${r.to}/x")`);
    }
    assert.equal((await get(`${url}${first.path}/go`)).headers.get('location'), '/next');
    for (const r of routes) { await get(`${url}${r.prefix}/deep?a=1`); assert.deepEqual(seen.at(-1), [r.prefix, `${r.standalone ? '' : r.prefix}/deep?a=1`]); }
    // 다른 백엔드의 길은 앞단을 안 거치고 바로 간다
    for (const b of others) for (const p of b.proxy_prefixes ?? []) { await get(`${url}${p}/x`); assert.deepEqual(seen.at(-1), [b.name, `${p}/x`]); }
  });
}
