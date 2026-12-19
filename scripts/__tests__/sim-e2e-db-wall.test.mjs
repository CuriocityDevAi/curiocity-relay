// M1-1219-C — scripts/sim-e2e-db-wall.sh 연습: 임시 폴더 · 빈 포트에 새 Postgres 를 띄워 벽을 세우고 치워 본다. 5432 는 건드리지 않는다.
// 방화벽(pf)은 관리자 암호가 필요해 여기서 켜 보지 못한다 — 규칙 문법만 본다. 실제로 막히는지는 wall --apply 가 끝에 스스로 확인한다.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const SCRIPT = path.resolve(import.meta.dirname, '../sim-e2e-db-wall.sh');
const ME = os.userInfo().username;
const run = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 60_000, env: { ...process.env, ...env } }); return { code: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') }; };
/** run 과 같지만 기다리는 동안 다른 시험이 나란히 돈다. */
const runSide = (cmd, args, env = {}) => new Promise((ok) => {
  const p = spawn(cmd, args, { timeout: 60_000, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { out += d; });
  p.on('close', (code) => ok({ code, out }));
});
const skip = run('initdb', ['--version']).code === 0 ? false : 'initdb 없음';
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

/** 역할 2개 · localhost 만 듣는 임시 서버. */
async function tempPg(t) {
  const dir = fs.mkdtempSync('/tmp/wall-'), data = path.join(dir, 'data'), port = await freePort();
  t.after(() => { run('pg_ctl', ['stop', '-D', data, '-m', 'immediate']); fs.rmSync(dir, { recursive: true, force: true }); });
  assert.equal((await runSide('initdb', ['-D', data, '-U', ME, '--auth=trust'])).code, 0);
  const up = run('pg_ctl', ['start', '-w', '-D', data, '-l', path.join(dir, 'log'), '-o', `-p ${port} -k ${dir} -c listen_addresses=localhost`]);
  assert.equal(up.code, 0, up.out);
  const sql = (host, role, q = 'select 1', pw = '') => run('psql', ['-X', '-w', '-h', host, '-p', String(port), '-U', role, '-d', 'postgres', '-tAc', q], { PGPASSWORD: pw });
  assert.equal(sql('127.0.0.1', ME, 'create role postgres superuser login').code, 0);
  const env = { WALL_REHEARSAL: '1', WALL_PORT: String(port), WALL_PGDATA: data, WALL_SOCKET_DIR: dir, WALL_OWNER_ROLE: ME };
  const files = () => ['pg_hba.conf', 'pg_ident.conf'].map((f) => fs.readFileSync(path.join(data, f), 'utf8'));
  return { dir, data, port, env, sql, files, wall: (args, more = {}) => run('bash', [SCRIPT, ...args], { ...env, ...more }) };
}

test('wall · dry-run 이 기본 — 아무것도 안 바뀐다', { skip }, async (t) => {
  const pg = await tempPg(t), before = pg.files();
  const r = pg.wall(['wall']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /바뀐 것 없음/);
  for (const said of [/before-sim-e2e-wall 2개/, /Mac 전체의 방화벽\(pf\) 기능/, /러너부터 멈춘다/]) assert.match(r.out, said);
  assert.deepEqual(pg.files(), before);
});

test('wall --apply — 본 계정 접속 6가지가 그대로 되고, 붙어 있던 접속도 안 끊긴다 · 두 번 해도 같다 · undo 로 원래대로', { skip }, async (t) => {
  const pg = await tempPg(t), before = pg.files();
  const started = pg.sql('127.0.0.1', ME, 'select pg_postmaster_start_time()').out;
  const held = spawn('psql', ['-X', '-w', '-h', 'localhost', '-p', String(pg.port), '-U', 'postgres', '-d', 'postgres', '-tAc', 'select pg_sleep(4)'], { stdio: 'ignore' });
  const heldExit = new Promise((ok) => held.on('exit', ok));
  await new Promise((ok) => setTimeout(ok, 500));
  const r = pg.wall(['wall', '--apply']);
  assert.equal(r.code, 0, r.out);
  assert.equal(await heldExit, 0, '벽을 세우는 동안 붙어 있던 접속이 끊기면 안 된다');
  assert.equal(r.out.split('바꾼 뒤 확인')[1].match(/✓ 본 계정/g).length, 6);
  assert.equal(pg.sql('127.0.0.1', ME, 'select pg_postmaster_start_time()').out, started, 'Postgres 가 다시 켜지면 안 된다');
  const once = pg.files();
  assert.equal(pg.wall(['wall', '--apply']).code, 0);
  assert.deepEqual(pg.files(), once);
  assert.equal(pg.wall(['check']).code, 0);
  const u = pg.wall(['undo', '--apply']);
  assert.equal(u.code, 0, u.out);
  assert.deepEqual(pg.files(), before);
});

test('벽 바깥 macOS 사용자는 소켓으로 못 들어온다 (이 사용자를 바깥 사람으로 두고)', { skip }, async (t) => {
  const pg = await tempPg(t);
  assert.equal(pg.sql(pg.dir, 'postgres').code, 0, '벽 전에는 된다');
  // 안쪽 사람 = 다른 이름 → 지금 사용자는 바깥. 확인이 어긋나 스스로 되돌리므로, 그 순간의 규칙을 손으로 넣어 본다.
  const plan = pg.wall(['wall'], { WALL_OWNER: 'someone-else' }).out;
  const blocks = [...plan.matchAll(/# >>> sim-e2e-db-wall\n[\s\S]*?# <<< sim-e2e-db-wall\n/g)].map((m) => m[0]);
  assert.equal(blocks.length, 2);
  const [hba, ident] = ['pg_hba.conf', 'pg_ident.conf'].map((f) => path.join(pg.data, f));
  fs.writeFileSync(hba, blocks[0] + fs.readFileSync(hba, 'utf8'));
  fs.appendFileSync(ident, blocks[1]);
  assert.equal(run('pg_ctl', ['reload', '-D', pg.data]).code, 0);
  await new Promise((r) => setTimeout(r, 500));
  for (const role of ['postgres', ME]) {
    const r = pg.sql(pg.dir, role);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /Peer authentication failed/);
  }
});

/** 진짜 sudo · pg_ctl · psql 대신 앞에 세우는 가짜. 방화벽 단계는 기록만 하고, AT 자리에서 ACT(신호 이름 · fail · wait)를 한다. */
function fakes(pg) {
  const bin = path.join(pg.dir, 'bin'), log = path.join(pg.dir, 'sudo.log'), real = (c) => run('which', [c]).out.trim();
  fs.mkdirSync(bin); fs.writeFileSync(log, '');
  const act = `act() { case "$ACT" in fail) echo "가짜 실패" >&2; exit 1;; wait) touch "${pg.dir}/here"; sleep 2;; *) for s in $ACT; do kill -"$s" "$(cat ${pg.dir}/pid)"; done;; esac; }\n`;
  const put = (name, body) => fs.writeFileSync(path.join(bin, name), `#!/bin/bash\n${act}${body}`, { mode: 0o755 });
  put('pg_ctl', `if [[ "$1" == reload ]]; then echo x >> ${pg.dir}/reloads; n=$(grep -c x ${pg.dir}/reloads); [[ ",$AT," != *",reload$n,"* ]] || act; fi\nexec ${real('pg_ctl')} "$@"\n`);
  // 규칙 검사 = reload 바로 전 · reload 뒤 첫 접속 확인 = reload 바로 뒤
  put('psql', `if [[ "$AT" == before && "$*" == *pg_hba_file_rules* ]]; then act; fi\nif [[ "$AT" == after && -e ${pg.dir}/reloads && ! -e ${pg.dir}/once ]]; then touch ${pg.dir}/once; act; fi\nexec ${real('psql')} "$@"\n`);
  put('sudo', `echo "$*" >> ${log}\ncase "$*" in\n  -u*--version) ;;\n  -u*) if [[ "$AT" == *getsin* ]]; then echo 1; else echo "Connection refused" >&2; exit 2; fi;;\n  tee*) cat > /dev/null; [[ "$AT" != tee ]] || act;;\n  *pfctl*-E*) [[ "$AT" != pf ]] || act;;\n  *pfctl*-F*) [[ ",$AT," != *,flush,* ]] || act;;\nesac\nexit 0\n`);
  const env = { PATH: `${bin}:${process.env.PATH}`, WALL_REHEARSAL: '0', WALL_RUNNER_USER: 'nobody' };
  const argv = ['-c', `echo $$ > ${pg.dir}/pid; exec bash "$0" wall --apply`, SCRIPT];
  return {
    env, argv, sudo: () => fs.readFileSync(log, 'utf8'), log: () => fs.readFileSync(path.join(pg.data, 'sim-e2e-wall.log'), 'utf8'),
    // pg.wall 은 스크립트를 바로 부르므로, 신호를 받을 번호를 남기려고 한 겹 감싼다.
    wall: (AT, ACT) => runSide('bash', argv, { ...pg.env, ...env, AT, ACT }),
  };
}
const six = (pg) => ['localhost', '127.0.0.1', pg.dir].flatMap((h) => ['postgres', ME].map((r) => pg.sql(h, r).code)).filter((c) => c === 0).length;
const liveRules = (pg) => pg.sql('127.0.0.1', ME, "select count(*) from pg_hba_file_rules where 'map=sim_e2e_wall' = any(options)").out.trim();
/** 프로세스를 끝내는 신호 = 전부 − 못 잡는 것(KILL · STOP) − 기본이 무시(CHLD …) − 잠깐 멈춤(TSTP …). 목록은 bash 가 아는 이름 그대로(EMT 처럼 node 가 모르는 것도 있다). */
const NOT_ENDING = ['KILL', 'STOP', 'CHLD', 'CONT', 'URG', 'WINCH', 'IO', 'INFO', 'TSTP', 'TTIN', 'TTOU'];
const FAULT = ['ILL', 'FPE', 'BUS', 'SEGV'];
const ENDING = [...run('bash', ['-c', 'kill -l']).out.matchAll(/SIG([A-Z0-9]+)/g)].map((m) => m[1]).filter((n) => !NOT_ENDING.includes(n));
/** 원래대로인가: 파일 2개 · 임시 파일 없음 · 본 계정 접속 6가지 · 방화벽까지 치움. */
function assertBack(pg, f, before) {
  assert.deepEqual(pg.files(), before);
  assert.equal(liveRules(pg), '0');
  assert.deepEqual(fs.readdirSync(pg.data).filter((n) => n.endsWith('.sim-e2e-tmp')), []);
  assert.equal(six(pg), 6);
  assert.match(f.sudo(), /pfctl -q -a \S+ -F rules\n.*rm -f \S+\.plist \S+/);
}

describe('중간에 멈추면 스스로 되돌린다', { skip, concurrency: 4 }, () => {
  for (const sig of ['HUP', 'INT', 'TERM', 'QUIT']) for (const at of ['before', 'reload1', 'after', 'pf']) {
    test(`${sig} · ${at}`, async (t) => {
      const pg = await tempPg(t), f = fakes(pg), before = pg.files(), r = await f.wall(at, sig);
      assert.equal(r.code, 3, r.out);
      assertBack(pg, f, before);
      assert.match(f.log(), sig === 'HUP' ? /창이 닫힘 — 되돌린다/ : new RegExp(`신호\\(${sig}\\) — 되돌린다`));
      assert.match(f.log(), /벽을 치움[\s\S]*되돌린 뒤 확인(\n.*✓ 본 계정.*){6}/);
    });
  }
  // 신호를 하나씩 적다 빠뜨리지 않게: 이 컴퓨터의 신호 전부에서 "끝내지 않는 것"만 뺀 나머지를 다 보내 본다.
  for (const sig of ENDING) {
    test(`끝내는 신호 전부 · ${sig}`, async (t) => {
      const pg = await tempPg(t), f = fakes(pg), before = pg.files(), r = await f.wall('pf', sig);
      assert.equal(r.code, FAULT.includes(sig) ? null : 3, r.out); // 고장 신호는 되돌린 뒤 그 신호로 끝난다
      assertBack(pg, f, before);
      assert.match(f.log(), /되돌린다[\s\S]*벽을 치움/);
    });
  }
  test('Ctrl-Z 로는 바뀐 채 멈춰 있지 않고 끝까지 간다', async (t) => {
    const pg = await tempPg(t), f = fakes(pg), r = await f.wall('pf', 'TSTP');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /끝 · 벽이 섰다/);
  });
  test('되돌리는 중에 끝내는 신호가 또 와도 끝까지 치운다', async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files(), r = await f.wall('getsin,flush', ENDING.join(' '));
    assert.equal(r.code, 3, r.out);
    assertBack(pg, f, before);
  });
  for (const at of ['reload1', 'tee', 'pf', 'getsin']) {
    test(`실패 · ${at}`, async (t) => {
      const pg = await tempPg(t), f = fakes(pg), before = pg.files(), r = await f.wall(at, 'fail');
      assert.equal(r.code, 3, r.out);
      assert.match(f.log(), /되돌린다[\s\S]*벽을 치움/);
      assertBack(pg, f, before);
    });
  }
  test('진짜로 창(터미널)이 닫혀 글을 찍을 곳이 없어도 되돌린다', async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files();
    const py = 'import os,pty,sys,time\np,fd=pty.fork()\nif p==0: os.execvp("bash",["bash"]+sys.argv[2:])\nend=time.time()+30\nwhile not os.path.exists(sys.argv[1]) and time.time()<end: time.sleep(.05)\nos.close(fd)\nsys.exit(os.WEXITSTATUS(os.waitpid(p,0)[1]))';
    const r = await runSide('python3', ['-c', py, path.join(pg.dir, 'here'), ...f.argv], { ...pg.env, ...f.env, AT: 'pf', ACT: 'wait' });
    assert.equal(r.code, 3, r.out);
    assertBack(pg, f, before);
    assert.match(f.log(), /창이 닫힘 — 되돌린다[\s\S]*벽을 치움/);
  });
  for (const [key, byte, sig] of [['Ctrl-\\', '1c', 'QUIT'], ['Ctrl-C', '03', 'INT']]) test(`진짜 터미널에서 ${key} 를 눌러도 되돌리고 화면에 알려 준다`, async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files();
    const py = 'import os,pty,sys,time\np,fd=pty.fork()\nif p==0: os.execvp("bash",["bash"]+sys.argv[3:])\nend=time.time()+30\nwhile not os.path.exists(sys.argv[1]) and time.time()<end: time.sleep(.05)\nos.write(fd,bytes.fromhex(sys.argv[2]))\nwhile True:\n  try: d=os.read(fd,4096)\n  except OSError: break\n  if not d: break\n  os.write(1,d)\ns=os.waitpid(p,0)[1]\nsys.exit(os.WEXITSTATUS(s) if os.WIFEXITED(s) else 99)';
    const r = await runSide('python3', ['-c', py, path.join(pg.dir, 'here'), byte, ...f.argv], { ...pg.env, ...f.env, AT: 'pf', ACT: 'wait' });
    assert.equal(r.code, 3, r.out);
    assertBack(pg, f, before);
    assert.ok(r.out.includes(`신호(${sig}) — 되돌린다`), r.out);
  });
  test('되돌리다 또 실패해도 나머지를 끝까지 치우고, 남은 것과 손으로 칠 한 줄을 보여 준다', async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files(), r = await f.wall('getsin,reload2,flush', 'fail');
    assert.equal(r.code, 4, r.out);
    assert.deepEqual(pg.files(), before);
    assert.match(r.out, /남은 것 2개:[\s\S]*Postgres 다시 읽기[\s\S]*방화벽 규칙/);
    assert.match(f.sudo(), /rm -f \S+\.plist/);
    assert.equal(six(pg), 6);
    const line = r.out.match(/손으로 칠 한 줄: (.+)/)[1];
    assert.ok(line.startsWith(`WALL_PGDATA='${pg.data}' bash `), '따로 준 자료 폴더가 한 줄에도 들어간다');
    const u = run('bash', ['-c', line], { ...pg.env, ...f.env });
    assert.equal(u.code, 0, u.out);
    assertBack(pg, f, before);
  });
  test('undo 도 reload 가 실패하면 나머지를 치우고 4 로 알린다', async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files();
    assert.equal((await f.wall('', '')).code, 0);
    const r = pg.wall(['undo', '--apply'], { ...f.env, AT: 'reload2', ACT: 'fail' });
    assert.equal(r.code, 4, r.out);
    assert.match(r.out, /남은 것 1개:/);
    assert.deepEqual(pg.files(), before);
    assert.match(f.sudo(), /-F rules\n.*rm -f/);
  });
  test('파일 끝 빈 줄이 여럿이어도 undo 뒤 그대로다', async (t) => {
    const pg = await tempPg(t);
    for (const n of ['pg_hba.conf', 'pg_ident.conf']) fs.appendFileSync(path.join(pg.data, n), '\n\n\n');
    const before = pg.files();
    assert.equal(pg.wall(['wall', '--apply']).code, 0);
    assert.equal(pg.wall(['undo', '--apply']).code, 0);
    assert.deepEqual(pg.files(), before);
  });
});

test('확인이 어긋나면 스스로 되돌린다', { skip }, async (t) => {
  const pg = await tempPg(t), before = pg.files();
  const r = pg.wall(['wall', '--apply'], { WALL_OWNER: 'someone-else' });
  assert.equal(r.code, 3, r.out);
  assert.deepEqual(pg.files(), before);
  assert.equal(pg.sql(pg.dir, 'postgres').code, 0);
});

test('연습 모드는 5432 를 거절한다 · 모르는 인자도', () => {
  assert.equal(run('bash', [SCRIPT, 'wall', '--apply'], { WALL_REHEARSAL: '1', WALL_PORT: '5432' }).code, 2);
  assert.equal(run('bash', [SCRIPT, 'wall', '--aply']).code, 1);
});

test('own-pg — 무작위 암호로만 열리고, 러너 .env 로 시험이 그 포트를 쓴다 · 암호는 안 찍힌다', { skip }, async (t) => {
  const dir = fs.mkdtempSync('/tmp/wall-'), data = path.join(dir, 'pg'), runner = path.join(dir, 'runner'), port = String(await freePort());
  t.after(() => { run('pg_ctl', ['stop', '-D', data, '-m', 'immediate']); fs.rmSync(dir, { recursive: true, force: true }); });
  fs.mkdirSync(runner);
  fs.writeFileSync(path.join(runner, '.env'), 'LANG=en_US.UTF-8\n');
  const env = { WALL_REHEARSAL: '1', OWN_PG_PORT: port, OWN_PG_DATA: data, OWN_PG_RUNNER_DIR: runner, OWN_PG_PLIST: path.join(dir, 'pg.plist') };
  assert.equal(run('bash', [SCRIPT, 'own-pg'], env).code, 0);
  assert.equal(fs.existsSync(data), false, 'dry-run 은 안 만든다');
  const r = run('bash', [SCRIPT, 'own-pg', '--apply'], env);
  assert.equal(r.code, 0, r.out);
  const text = fs.readFileSync(path.join(runner, '.env'), 'utf8'), got = Object.fromEntries(text.trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => l.split('=')));
  assert.equal(fs.statSync(path.join(runner, '.env')).mode & 0o777, 0o600);
  assert.deepEqual([got.LANG, got.DB_PORT, got.PGPORT, got.DB_USERNAME], ['en_US.UTF-8', port, port, 'postgres']);
  assert.ok(got.DB_PASSWORD.length >= 40 && !r.out.includes(got.DB_PASSWORD));
  const up = run('pg_ctl', ['start', '-w', '-D', data, '-l', path.join(dir, 'log')]);
  assert.equal(up.code, 0, up.out);
  const login = (pw) => run('psql', ['-X', '-w', '-h', 'localhost', '-U', 'postgres', '-d', 'postgres', '-tAc', 'select 1'], { PGPORT: port, PGPASSWORD: pw }).code;
  assert.equal(login(got.DB_PASSWORD), 0);
  assert.notEqual(login('postgres'), 0);
});

test('방화벽 규칙 — 문법이 맞고 시험 사용자 한 명 · 포트 하나만 막는다', { skip: process.platform !== 'darwin' && 'macOS 만' }, () => {
  const src = fs.readFileSync(SCRIPT, 'utf8'), rule = src.match(/pf_rule\(\) \{ echo "(.+)"; \}/)[1].replace('$PORT', '5432').replace('$1', '599');
  const r = spawnSync('/sbin/pfctl', ['-nvf', '-'], { input: rule + '\n', encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^block return out quick proto tcp from any to any port = 5432 user = 599$/m);
});
