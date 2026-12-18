// M3-1218-A · U10 · 작은 가짜 앱(별도 프로세스)으로 왕복 시험.
// 글 · 버튼 · 목록 왕복 · LLM 답 있음/없음 · 새는 길 막힘 · 두 번 돌려 기록 같음 · 끝난 뒤 포트 0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakes } from '../hub.mjs';
import { chatRows, rowText } from '../../shell/lanes/chat/model.mjs';
import { manifest, lanes, root } from './fixtures/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(HERE, 'fixtures/toy-app.mjs');
const PRELOAD = path.join(HERE, '../guard-preload.mjs');

function startApp(env) {
  const child = spawn(process.execPath, ['--import', PRELOAD, APP], { env: { PATH: process.env.PATH, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolve, reject) => {
    let out = '';
    let err = '';
    const t = setTimeout(() => { child.kill('SIGKILL'); reject(new Error(`가짜 앱이 뜨지 않았다\n${err}`)); }, 10000);
    child.stderr.on('data', (c) => { err += c; });
    child.stdout.on('data', (c) => {
      out += c;
      const m = /READY (\d+)/.exec(out);
      if (m) { clearTimeout(t); resolve({ child, base: `http://127.0.0.1:${m[1]}` }); }
    });
    child.once('exit', (code) => { clearTimeout(t); reject(new Error(`가짜 앱이 끝났다 code=${code}\n${err}`)); });
  });
}

const stop = (child) => new Promise((r) => { if (child.exitCode != null) return r(child.exitCode); child.once('exit', (c) => r(c)); child.kill('SIGTERM'); });
const call = async (req) => (await fetch(req.url, { method: req.method, headers: req.headers, body: req.body })).json();

/** 한 판: 손님 인사 → 버튼 → 목록 고름 → 차 고름 → 직원 부름 → 표에 없는 말 → 새는 길 시도. */
async function scenario() {
  const hub = await startFakes({ manifest, root });
  const { child, base } = await startApp({ ...hub.env, TOY_LEAK_PROBE_URL: 'https://wa-probe.sim-real.invalid/v21.0/1/messages' });
  const wa = hub.fakes.wa;
  const replies = [];
  try {
    replies.push(await call(wa.inbound('customer', { text: 'hi' }, { baseUrl: base, secret: 'sim-test-secret' })));
    replies.push(await call(wa.inbound('customer', { reply: { kind: 'button', id: 'b-menu', title: 'Menu' } }, { baseUrl: base })));
    replies.push(await call(wa.inbound('customer', { reply: { kind: 'list', id: 'r-1', title: 'Tea' } }, { baseUrl: base })));
    replies.push(await call(wa.inbound('customer', { reply: { kind: 'button', id: 'b-staff', title: 'Staff' } }, { baseUrl: base })));
    replies.push(await call(wa.inbound('customer', { text: 'what is the weather' }, { baseUrl: base })));
    replies.push(await (await fetch(`${base}/leak-try`, { method: 'POST' })).json());
  } finally {
    const code = await stop(child);
    replies.push({ exit: code });
    await hub.close();
  }
  return { hub, replies, ports: [...Object.values(hub.env).filter((v) => /^http:/.test(v)), base] };
}

test('가짜 앱(별도 프로세스) 왕복 · LLM 있음/없음 · 새는 길 막힘 · 두 번 같음 · 포트 0', async (t) => {
  const a = await scenario();

  await t.test('LLM 답 있음 4번 · 없음 1번(오류 + 입력 남김)', () => {
    assert.deepEqual(a.replies.slice(0, 5).map((r) => r.intent ?? `llm ${r.llm}`), ['greet', 'menu', 'order', 'staff', 'llm 500']);
    const no = a.hub.problems().filter((p) => p.reason === '정해진 답 없음');
    assert.equal(no.length, 1);
    assert.equal(no[0].input, 'user\nwhat is the weather');
  });

  await t.test('글 · 버튼 · 목록이 말 목록으로 쌓이고 대화 레인이 그린다', () => {
    const text = chatRows(lanes[0], a.hub.fakes.wa.messages()).rows.map(rowText).join('\n');
    assert.equal(text, [
      '[00:00] 손님: hi',
      '[00:00] 봇: hello! pick one', '  [버튼] Menu | Staff',
      '[00:00] 손님: Menu',
      '[00:00] 봇: our menu', '  [목록 · See]', '    Drinks: Tea / Coffee',
      '[00:00] 손님: Tea',
      '[00:00] 봇: ok: order',
      '[00:00] 손님: Staff',
      '[00:00] 봇: ok: staff',
      '[00:00] 봇: customer wants staff',
      '[00:00] 손님: what is the weather',
      '[00:00] 봇: sorry, again please',
    ].join('\n'));
  });

  await t.test('줄기는 짝마다 따로(per_pair)', () => {
    const th = a.hub.fakes.wa.threads();
    assert.deepEqual(Object.keys(th).sort(), ['agent~customer', 'agent~staff']);
    assert.equal(th['agent~staff'].length, 1);
  });

  await t.test('새는 길: 앱이 진짜 호스트로 나가려 하면 막히고 빨강', () => {
    assert.deepEqual(a.replies[5], { blocked: true, error: 'LeakBlocked' });
    assert.deepEqual(a.hub.leaks().map((l) => [l.host, l.method]), [['wa-probe.sim-real.invalid', 'POST']]);
    assert.equal(a.hub.verdict().red, true);
  });

  await t.test('두 번 돌려도 기록이 같다(시각 · id = 주입 시계 · 번호)', async () => {
    const b = await scenario();
    assert.deepEqual(b.hub.log(), a.hub.log());
    assert.deepEqual(b.hub.fakes.wa.messages(), a.hub.fakes.wa.messages());
    assert.equal(a.hub.log()[0].message.at, '2026-01-01T00:00:00.000Z');
  });

  await t.test('끝난 뒤 포트 0 · 앱 프로세스 끝남', async () => {
    assert.equal(a.replies.at(-1).exit, 0);
    for (const u of a.ports) await assert.rejects(fetch(u), /fetch failed/, `아직 열린 포트: ${u}`);
  });
});
