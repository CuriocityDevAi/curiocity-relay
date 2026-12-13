// M2-1213-AD — 재생기는 한 벌씩만 · 지키는 길 0개는 초록이 아니다.  실행: node --test scripts/__tests__/sim-replay/lock.test.mjs
// 서버 · DB · 채널 없이 돈다: 진짜 sim-replay.sh 를 임시 폴더에 복사하고 본체(run.mjs) 자리에 가짜를 둔다.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-replay-lock-'));
fs.mkdirSync(path.join(TMP, 'scripts'));
fs.mkdirSync(path.join(TMP, 'sim/core/replay'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'scripts/sim-replay.sh'), path.join(TMP, 'scripts/sim-replay.sh'));
// 가짜 본체: 시작 · 끝을 적고, FAKE_MS 만큼 돌고, FAKE_READY 를 진짜와 같은 줄로 찍는다.
fs.writeFileSync(path.join(TMP, 'sim/core/replay/run.mjs'), `
import fs from 'node:fs';
import { spawn } from 'node:child_process';
const { FAKE_LOG, FAKE_TAG = 'x', FAKE_MS = '0', FAKE_READY = '1', FAKE_CODE = '0', FAKE_CHILD } = process.env;
const note = (w) => FAKE_LOG && fs.appendFileSync(FAKE_LOG, FAKE_TAG + ' ' + w + '\\n');
note('start');
if (FAKE_CHILD) { const c = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); c.unref(); fs.writeFileSync(FAKE_CHILD, String(c.pid)); }
console.log('[  0초] 승인된 길 1개 · 재생할 길 ' + FAKE_READY + '개 · 재생 불가 0개');
setTimeout(() => { console.log('결과: 초록 0 · 종료 코드 ' + FAKE_CODE); note('end'); process.exit(Number(FAKE_CODE)); }, Number(FAKE_MS));
`);
const running = new Set(), strays = [];
after(() => { for (const c of running) c.kill('SIGKILL'); for (const p of strays) try { process.kill(p, 'SIGKILL'); } catch { /* 이미 없음 */ } fs.rmSync(TMP, { recursive: true, force: true }); });

let n = 0;
const fresh = () => { const d = path.join(TMP, `case${++n}`); fs.mkdirSync(d); return { SIM_REPLAY_LOCK: path.join(d, 'lock'), FAKE_LOG: path.join(d, 'log'), dir: d }; };
function run(env, args = []) {
  const child = spawn('bash', [path.join(TMP, 'scripts/sim-replay.sh'), ...args], { env: { ...process.env, ...env } });
  running.add(child);
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  const done = new Promise((ok) => child.on('close', (code, signal) => { running.delete(child); ok({ code, signal, out }); }));
  return { child, done, out: () => out };
}
const until = async (what, ok) => { for (let i = 0; i < 200; i++) { if (ok()) return; await new Promise((r) => setTimeout(r, 50)); } assert.fail(`기다려도 안 됨: ${what}`); };
const lines = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n') : []);

test('둘을 동시에 시작하면 둘째는 첫째가 끝난 뒤에 돈다', async () => {
  const env = fresh();
  const a = run({ ...env, FAKE_TAG: 'a', FAKE_MS: '2000' });
  await until('첫째 시작', () => lines(env.FAKE_LOG).includes('a start'));
  const b = run({ ...env, FAKE_TAG: 'b' });
  const [ra, rb] = await Promise.all([a.done, b.done]);
  assert.deepEqual([ra.code, rb.code], [0, 0], ra.out + rb.out);
  assert.deepEqual(lines(env.FAKE_LOG), ['a start', 'a end', 'b start', 'b end']);
  assert.match(rb.out, /다른 재생기가 도는 중[\s\S]*pid \d+[\s\S]*앞 재생이 끝남/);
});

test('첫째가 kill -9 로 죽어도 잠금이 남지 않는다 — 첫째가 남긴 자식도 붙들지 않는다', async () => {
  const env = fresh(), pidFile = path.join(env.dir, 'child');
  const a = run({ ...env, FAKE_TAG: 'a', FAKE_MS: '30000', FAKE_CHILD: pidFile });
  await until('첫째의 자식', () => fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8'));
  const orphan = Number(fs.readFileSync(pidFile, 'utf8'));
  strays.push(orphan);
  a.child.kill('SIGKILL');
  await a.done;
  process.kill(orphan, 0); // 자식은 살아 있다
  const b = await run({ ...env, FAKE_TAG: 'b' }, ['--wait', '0']).done;
  assert.equal(b.code, 0, b.out);
  assert.ok(lines(env.FAKE_LOG).includes('b end'));
});

test('기다림 상한을 넘기면 본체를 부르지 않고 안내하며 종료 2', async () => {
  const env = fresh();
  const a = run({ ...env, FAKE_TAG: 'a', FAKE_MS: '30000' });
  await until('첫째 시작', () => lines(env.FAKE_LOG).includes('a start'));
  const b = await run({ ...env, FAKE_TAG: 'b' }, ['--wait', '1']).done;
  assert.equal(b.code, 2, b.out);
  assert.match(b.out, /초록도 빨강도 아님[\s\S]*1초 넘게[\s\S]*pid \d+[\s\S]*--wait/);
  assert.ok(!lines(env.FAKE_LOG).includes('b start'));
  a.child.kill('SIGKILL');
  await a.done;
});

test('기다리는 중에 취소하면 143 · 본체를 부르지 않는다', async () => {
  const env = fresh();
  const a = run({ ...env, FAKE_TAG: 'a', FAKE_MS: '30000' });
  await until('첫째 시작', () => lines(env.FAKE_LOG).includes('a start'));
  const b = run({ ...env, FAKE_TAG: 'b' });
  await until('둘째 대기', () => b.out().includes('기다림'));
  b.child.kill('SIGTERM');
  assert.equal((await b.done).code, 143);
  assert.ok(!lines(env.FAKE_LOG).includes('b start'));
  a.child.kill('SIGKILL');
  await a.done;
});

test('지키는 길 0개면 크게 알리고 종료 4 · 길이 있으면 그대로 0 · 본체의 빨강 · 오류는 안 바꾼다', async () => {
  const of = (extra) => run({ ...fresh(), ...extra }).done;
  const zero = await of({ FAKE_READY: '0' });
  assert.equal(zero.code, 4, zero.out);
  assert.match(zero.out, /지키는 길 0개 — .*초록이 아님/);
  assert.match(zero.out, /결과: .*종료 코드 4/, '결과 줄도 같은 코드를 말한다');
  const one = await of({ FAKE_READY: '10' });
  assert.equal(one.code, 0, one.out);
  assert.doesNotMatch(one.out, /지키는 길 0개/);
  assert.equal((await of({ FAKE_READY: '0', FAKE_CODE: '1' })).code, 1);
  assert.equal((await of({ FAKE_CODE: '2' })).code, 2);
  assert.equal((await run(fresh(), ['--wait', 'abc']).done).code, 2);
});

test('본체가 "재생할 길 N개" 줄을 찍는다 — 0개 판정이 기대는 글', () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'sim/core/replay/run.mjs'), 'utf8'), /· 재생할 길 \$\{ready\.length\}개 ·/);
});
