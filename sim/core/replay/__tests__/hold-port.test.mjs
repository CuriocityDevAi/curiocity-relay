// M1-1214-G: 두 벌이 동시에 떠도 같은 포트를 고르지 않는다.  실행: node --test sim/core/replay/__tests__/hold-port.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { EnvError, holdPort } from '../stack.mjs';

const STACK = new URL('../stack.mjs', import.meta.url).href;
const openable = (port) => new Promise((r) => { const s = net.createServer().once('error', () => r(false)).listen(port, '127.0.0.1', () => s.close(() => r(true))); });
/** 빈 포트 n 개 — 짝 포트(+20000)까지 빈 것만. 짝이 32768 아래라 OS 가 남에게 아무 때나 나눠 주는 자리와 안 겹친다. */
async function spare(n) {
  const out = [];
  for (let p = 10_500 + (process.pid % 2_000); out.length < n; p++) if (await openable(p) && await openable(p + 20_000)) out.push(p);
  return out;
}
/** 다른 프로세스가 포트를 하나 잡고 죽을 때까지 들고 있는다 (서버는 띄우지 않는다 = 백엔드를 기다리는 1분). */
const other = (list) => new Promise((resolve, reject) => {
  const p = spawn(process.execPath, ['--input-type=module', '-e', `import { holdPort } from ${JSON.stringify(STACK)}; console.log((await holdPort(${JSON.stringify(list)}, '시험')).port); setInterval(() => {}, 1e6);`, 'hold-port'], { stdio: ['ignore', 'pipe', 'inherit'] });
  p.stdout.once('data', (d) => resolve({ port: Number(d), die: () => new Promise((r) => { p.once('exit', r); p.kill('SIGKILL'); }) }));
  p.once('exit', (code) => reject(new Error('포트를 못 잡고 끝남 ' + code)));
});

test('동시에 고른 네 벌이 서로 다른 포트를 받고, 다 차면 오류, 죽으면 저절로 풀린다', async () => {
  const list = await spare(4), held = await Promise.all(list.map(() => other(list)));
  try {
    assert.deepEqual(held.map((h) => h.port).sort(), [...list].sort());
    await assert.rejects(holdPort(list, '시험'), EnvError);
    await held[0].die();
    const again = await holdPort(list, '시험');
    assert.equal(again.port, held[0].port);
    again.release();
  } finally { await Promise.all(held.slice(1).map((h) => h.die())); }
});

test('상시 서버 포트 8093~8098 은 목록에 있어도 고르지 않는다', async () => {
  await assert.rejects(holdPort([8093, 8094, 8095, 8096, 8097, 8098], '시험'), EnvError);
  const [p] = await spare(1), got = await holdPort([8095, p], '시험');
  assert.equal(got.port, p);
  got.release();
});
