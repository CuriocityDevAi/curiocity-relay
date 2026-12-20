// boot.sh 의 문지기와 치우기 (M2-1219-AF). 서버를 띄우지 않는다 — 진짜로 띄운 기록은 PR 본문에 있다.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const BOOT = fileURLToPath(new URL('../boot.sh', import.meta.url));
// 진짜 Wing 이 떠 있는 컴퓨터에서도 돌게 기본 포트를 쓰지 않는다.
const PORTS = ['--port', '48386', '--wing-port', '48387', '--pg-port', '48388', '--front-port', '48385'];
const listen = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => ok(s)); });
const born = (pid) => execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8' }).replace(/\s+/g, ' ').trimEnd();

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-boot-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const run = path.join(dir, 'run');
  const env = { ...process.env, HOME: dir, SIM_WING_RUN_DIR: run, SIM_WING_FREE_MB: '9000', SIM_WING_MEROS_PORTS: '8093 8094 8095' };
  const boot = (args, more = {}) => { const r = spawnSync('bash', [BOOT, ...PORTS, ...args], { env: { ...env, ...more }, encoding: 'utf8', timeout: 30_000 }); return { code: r.status, out: r.stdout + r.stderr }; };
  const leave = (owner, pids = '') => { fs.mkdirSync(run, { recursive: true }); fs.writeFileSync(path.join(run, 'owner'), owner); fs.writeFileSync(path.join(run, 'pids'), pids); };
  return { dir, run, boot, leave };
}
// 고아 프로세스를 하나 띄운다(실제로 남는 모양). 시험이 부모면 죽은 뒤에도 거둘 때까지 번호가 남아 있다.
function sleeper(t) {
  const pid = Number(execFileSync('sh', ['-c', 'sleep 300 >/dev/null 2>&1 & echo $!'], { encoding: 'utf8' }));
  const alive = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
  t.after(() => { if (alive()) process.kill(pid, 'SIGKILL'); });
  return { pid, alive };
}

test('여유가 있으면 띄울 수 있다고 하고 아무것도 남기지 않는다', (t) => {
  const { boot, run } = setup(t);
  const r = boot(['--check-only']);
  assert.equal(r.code, 0, r.out);
  assert.equal(fs.existsSync(run), false);
});

test('메모리가 모자라면 남은 것과 필요한 것을 말하고 멈춘다', (t) => {
  const r = setup(t).boot(['--check-only'], { SIM_WING_FREE_MB: '900' });
  assert.equal(r.code, 4);
  assert.match(r.out, /900MB.*2500MB/);
});

test('MEROS 설계심이 켜져 있으면 알리고 멈춘다', async (t) => {
  const s = await listen(); t.after(() => s.close());
  const r = setup(t).boot(['--check-only'], { SIM_WING_MEROS_PORTS: `8093 ${s.address().port}` });
  assert.equal(r.code, 5);
  assert.match(r.out, /MEROS 설계심이 켜져 있음/);
});

test('남이 쓰는 포트면 건드리지 않고 멈춘다', async (t) => {
  const s = await listen(); t.after(() => s.close());
  const r = setup(t).boot(['--check-only', '--port', String(s.address().port)]);
  assert.equal(r.code, 3);
  assert.equal(s.listening, true);
});

test('상시 설계심 자리 · 겹친 포트 · 숫자 아닌 포트는 받지 않는다', (t) => {
  const { boot } = setup(t);
  for (const args of [['--port', '8095'], ['--port', '48387'], ['--port', 'abc'], ['--port', ''], ['--nope']]) {
    assert.equal(boot(['--check-only', ...args]).code, 2, args.join(' '));
  }
});

test('지난번에 죽으며 남긴 프로세스 · 폴더 · 시작 기록을 다음 실행이 치운다', async (t) => {
  const { boot, leave, run, dir } = setup(t), left = sleeper(t), side = path.join(dir, 'side.json');
  leave('999999|없는 때', `${left.pid}|${born(left.pid)}\n`);
  fs.writeFileSync(side, '{}'); fs.writeFileSync(path.join(run, 'sidecar'), side + '\n');
  assert.equal(boot(['--clean']).code, 0);
  assert.equal(left.alive(), false);
  assert.deepEqual([fs.existsSync(run), fs.existsSync(side)], [false, false]);
});

test('번호가 남에게 다시 쓰였으면 그 프로세스는 죽이지 않는다', async (t) => {
  const { boot, leave } = setup(t), other = sleeper(t);
  leave('999999|없는 때', `${other.pid}|Mon Jan 1 00:00:00 2001\n`);
  assert.equal(boot(['--clean']).code, 0);
  assert.equal(other.alive(), true);
});

test('돌고 있는 Wing 은 --clean 도 둘째 실행도 건드리지 않는다', async (t) => {
  const { boot, leave, run } = setup(t), live = sleeper(t);
  leave(`${live.pid}|${born(live.pid)}\n`, `${live.pid}|${born(live.pid)}\n`);
  for (const a of ['--clean', '--check-only']) assert.equal(boot([a]).code, 3, a);
  assert.equal(live.alive(), true);
  assert.equal(fs.existsSync(run), true);
});

test('이 명령이 만들지 않은 폴더는 지우지 않는다', (t) => {
  const { boot, run } = setup(t);
  fs.mkdirSync(run); fs.writeFileSync(path.join(run, '남의것'), 'x');
  assert.equal(boot(['--clean']).code, 3);
  assert.equal(fs.existsSync(path.join(run, '남의것')), true);
});

test('두 언어 이름이 6개 모두 있다', () => {
  const { $comment, ...names } = JSON.parse(fs.readFileSync(new URL('../seed/names.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(names).length, 6);
  for (const [h, n] of Object.entries(names)) assert.ok(n['id-ID'] && n['en-US'] && n['id-ID'] !== n['en-US'], h);
});
