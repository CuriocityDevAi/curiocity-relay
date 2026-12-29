// R0-1219-AU · M1-1219-BP(출처 여럿) · fake-pay.json 을 둔 모든 어댑터를 그 설정 그대로, 적힌 명령으로 띄워 본다(앱 서버만 가짜 · 자료 = fixtures/fake-pay.json). 어댑터가 늘면 저절로 같이 돈다.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { validate } from '../../../../docs/plans/sim-contract-v3/check.mjs';
import { expand } from '../../replay/adapter-manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'sim/apps');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const apps = fs.readdirSync(APPS).filter((d) => fs.existsSync(path.join(APPS, d, 'fake-pay.json')));
const schemas = { 정본: [read(path.join(ROOT, 'specs/sim/manifest.schema.json')), '#/$defs/v3/$defs/fake_pay'], 초안: [read(path.join(ROOT, 'docs/plans/sim-contract-v3/manifest.v3.schema.json')), '#/$defs/fake_pay'] };
const check = (config) => Object.values(schemas).map(([root, $ref]) => validate({ $ref }, config, root));

const servers = [], children = [], dirs = [];
after(() => {
  for (const c of children) c.kill('SIGKILL');
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
});
const listen = (s) => new Promise((ok) => { servers.push(s); s.listen(0, '127.0.0.1', () => ok(s.address().port)); });
const freePort = async () => { const s = http.createServer(); const port = await listen(s); await new Promise((ok) => { s.close(ok); }); return port; };

test('가짜 결제 칸을 쓰는 어댑터가 있다', () => assert.ok(apps.length > 0));

for (const id of apps) {
  const file = path.join(APPS, id, 'fake-pay.json'), config = read(file);

  test(`${id} · 설정이 약속(정본 · 초안 스키마)을 지키고, 틀린 설정은 걸린다`, () => {
    assert.deepEqual(check(config), [[], []]);
    const { wrong_by: _, ...noAmount } = config.notify;
    for (const bad of [{ ...config, path: 'no-slash' }, { ...config, typo: 1 }, { ...config, notify: noAmount }, { ...config, notify: { ...config.notify, sign: { ...config.notify.sign, method: 'nope' } } }]) {
      for (const errs of check(bad)) assert.ok(errs.length > 0);
    }
    assert.match(config.notify.sign.secret, /^\$\{[\w.]+\}$/, '열쇠는 설정에 적지 않고 값 파일을 가리킨다');
  });

  test(`${id} · 띄워서 금액을 보고 알림마다 한 번씩 누르면 적힌 그대로 간다`, { timeout: 20_000 }, async () => {
    const want = read(path.join(APPS, id, 'fixtures/fake-pay.json')), looks = want.looks ?? [], hooks = [], home = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-pay-'));
    dirs.push(home);
    const has = (headers, part) => Object.entries(part).every(([k, v]) => headers[k] === v);
    const port = await listen(http.createServer(async (req, res) => {
      let body = ''; for await (const c of req) body += c;
      if (req.method === 'POST') hooks.push({ url: req.url, signed: has(req.headers, want.notices.headers), body: JSON.parse(body) });
      // 출처가 여럿이면(bills) 자료의 reads 가 출처마다 읽는 주소와 답을 적는다 · 하나면 read + answer · also = 청구서 말고 더 묻는 주소
      const read = [...(want.reads ?? [{ ...want.read, answer: want.answer }]), ...looks.map((l) => l.read), ...(want.also ?? [])].find((r) => req.url === r.url && has(req.headers, r.headers));
      const ok = req.method === 'POST' ? req.url === want.notices.url : Boolean(read);
      res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' });
      res.end(JSON.stringify(req.method === 'POST' ? {} : read?.answer ?? {}));
    }));
    const env = { PATH: process.env.PATH, HOME: home }, values = expand(config.values, env);
    fs.mkdirSync(path.dirname(values), { recursive: true });
    fs.writeFileSync(values, JSON.stringify(want.values).replaceAll('${port}', port));

    const own = await freePort();
    const child = spawn('node', ['sim/core/fakes/pay.mjs', file, String(own)], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'inherit'] });
    children.push(child);
    const gone = new Promise((ok) => { child.on('exit', ok); });
    await Promise.race([new Promise((ok) => { let log = ''; child.stdout.on('data', (d) => { log += d; if (log.includes(`READY ${own}\n`)) ok(); }); }), gone.then((c) => assert.fail(`뜨지 못하고 끝남 ${c}`))]);

    const at = `http://127.0.0.1:${own}${config.path}`;
    for (const cookie of want.cookies) {
      const html = await (await fetch(at, { headers: { cookie } })).text();
      for (const words of want.screen) assert.ok(html.includes(words), `${cookie} · ${words}`);
    }
    assert.equal(hooks.length, 0);
    const from = want.press ?? '', mark = from ? `<input type="hidden" name="from" value="${from}">` : '';
    const payId = new RegExp(`name="id" value="([^"]+)">${mark}`).exec(await (await fetch(at, { headers: { cookie: want.cookies[0] } })).text())[1];
    assert.deepEqual(Object.keys(want.notices.bodies), Object.keys(config.notify.bodies));
    for (const [kind, body] of Object.entries(want.notices.bodies)) {
      const r = await fetch(`${at}/${kind}`, { method: 'POST', headers: { cookie: want.cookies[0] }, body: new URLSearchParams({ id: payId, ...(from && { from }) }) });
      assert.equal(r.status, 200, kind);
      assert.deepEqual(hooks.splice(0), [{ url: want.notices.url, signed: true, body }], kind);
    }
    // looks = 답 모양이 다른 장바구니. pays 가 있으면 그 번호로 알림이 가고, 없으면 단추도 알림도 없다.
    for (const { name, from: place, cookie, screen, pays } of looks) {
      const html = await (await fetch(at, { headers: { cookie } })).text();
      for (const words of screen) assert.ok(html.includes(words), `${name} · ${words}`);
      const r = await fetch(`${at}/paid`, { method: 'POST', headers: { cookie }, body: new URLSearchParams({ id: pays ?? 'pr_none', ...(place && { from: place }) }) });
      assert.equal(r.status, pays ? 200 : 409, name);
      assert.deepEqual(hooks.splice(0).map((h) => [h.signed, h.body.data.payment_request_id]), pays ? [[true, pays]] : [], name);
    }
    child.kill('SIGTERM');
    assert.equal(await gone, 0);
  });
}
