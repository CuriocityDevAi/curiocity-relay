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
  // 파일을 쓴 뒤의 규칙 검사 = reload 바로 전 · reload 뒤 첫 접속 확인 = reload 바로 뒤
  put('psql', `if [[ "$AT" == before && -e ${pg.dir}/awks && "$*" == *pg_hba_file_rules* ]]; then act; fi\nif [[ "$AT" == after && -e ${pg.dir}/reloads && ! -e ${pg.dir}/once ]]; then touch ${pg.dir}/once; act; fi\nexec ${real('psql')} "$@"\n`);
  // wall 의 awk 첫 번째 = pg_ident.conf 를 쓰는 순간 · 두 번째 = pg_hba.conf
  put('awk', `echo x >> ${pg.dir}/awks; n=$(grep -c x ${pg.dir}/awks); [[ "$AT" != "write$n" ]] || act\nexec ${real('awk')} "$@"\n`);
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

function assertRestarts(pg) {
  const r = run('pg_ctl', ['restart', '-w', '-D', pg.data, '-l', path.join(pg.dir, 'log')]);
  assert.equal(r.code, 0, r.out);
  assert.equal(six(pg), 6);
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
  // 파일을 쓰는 순간에는 화면 출력이 그 파일로 가 있다 — 되돌리기 글이 설정 파일에 들어가면 Postgres 가 다시 안 켜진다.
  for (const sig of ['HUP', 'INT', 'TERM', 'QUIT', 'INT TERM QUIT USR1']) for (const at of ['write1', 'write2']) {
    test(`파일을 쓰는 순간 · ${sig} · ${at}`, async (t) => {
      const pg = await tempPg(t), f = fakes(pg), before = pg.files(), r = await f.wall(at, sig);
      assert.equal(r.code, 3, r.out);
      assertBack(pg, f, before);
      assertRestarts(pg);
      if (sig !== 'HUP') assert.match(r.out, /되돌린 뒤 확인(\n.*✓ 본 계정.*){6}\n.*✓ 설정 파일/);
    });
  }
  // 되돌리기 함수의 n 번째 명령 바로 앞에 신호를 하나 더 넣는다(bash 의 DEBUG trap · BASH_ENV 로 끼움) — 막 시작한 틈에 말없이 끝나면 안 된다.
  for (const [why, act] of [['실패', 'fail'], ['신호', 'INT']]) for (const n of [1, 2, 3, 4]) {
    test(`${why}로 되돌리기를 막 시작한 순간(명령 ${n})에 신호가 또 와도 되돌린다`, async (t) => {
      const pg = await tempPg(t), f = fakes(pg), before = pg.files(), hook = path.join(pg.dir, 'hook');
      fs.writeFileSync(hook, `RB=0\nset -T\ntrap '[[ "\${FUNCNAME[0]:-}" != roll_back || $((RB += 1)) -ne ${n} ]] || { echo x >> "${pg.dir}/hooked"; kill -USR1 $$; }' DEBUG\n`);
      f.env.BASH_ENV = hook;
      const r = await f.wall('pf', act);
      assert.ok(fs.existsSync(path.join(pg.dir, 'hooked')), '신호를 정말 넣었다');
      assert.equal(r.code, 3, r.out);
      assertBack(pg, f, before);
      assert.match(f.log(), /되돌린다[\s\S]*벽을 치움/);
    });
  }
  test('check · 되돌린 뒤 확인이 설정 파일의 틀린 줄을 알아챈다', async (t) => {
    const pg = await tempPg(t);
    assert.equal(pg.wall(['wall', '--apply']).code, 0);
    assert.equal(pg.wall(['check']).code, 0);
    fs.appendFileSync(path.join(pg.data, 'pg_hba.conf'), '[sim-e2e-db-wall] 되돌린 뒤 확인\n');
    for (const args of [['check'], ['undo', '--apply']]) {
      const r = pg.wall(args);
      assert.equal(r.code, 3, r.out);
      assert.match(r.out, /✗ 설정 파일 · 틀리거나 빠진 줄 1 /);
    }
    assert.equal(pg.wall(['wall', '--apply']).code, 2, '이미 틀린 줄이 있으면 시작하지 않는다');
  });
  // 벽을 세운 뒤 파일만 망가뜨린다 — 켜져 있는 Postgres 는 앞의 규칙을 써서 접속 6가지는 그대로 ✓ 다. boots · n = 다시 켜면 켜지나 · 접속 몇 개.
  const OURS = /# >>> sim-e2e-db-wall\n[\s\S]*?# <<< sim-e2e-db-wall\n/, HBA = 'pg_hba.conf', IDENT = 'pg_ident.conf';
  const drop = (re) => (x) => x.split('\n').filter((l) => !re.test(l)).join('\n');
  const BROKEN = [
    // 리뷰 M0-1219-J 의 표 일곱 줄 (한 줄에 두 가지면 둘 다)
    ['hba 빈 파일', HBA, () => '', 3, false],
    ['hba 주석만', HBA, () => '# 주석\n', 3, false],
    ['hba 우리 블록만', HBA, (x) => x.match(OURS)[0], 3, true, 2],
    ['ident 빈 파일', IDENT, () => '', 3, true, 4],
    ['hba 안내 글 섞임', HBA, (x) => `${x}[sim-e2e-db-wall] 되돌린 뒤 확인\n`, 3, false],
    ['hba 바이트 중간에서 잘림', HBA, (x) => x.slice(0, x.search(/^host\s+all.*127/m) + 8), 3, false],
    ['ident 엉뚱한 글', IDENT, () => '엉뚱한\n', 3, true, 4],
    ['ident 틀린 정규식', IDENT, () => 'sim_e2e_wall "/(" postgres\n', 3, true, 4],
    ['hba 파일 없음', HBA, null, 2, false],
    ['ident 읽기 권한 없음', IDENT, 0o000, 2],
    // 같은 갈래: 한 줄만 빠짐
    ['hba 127.0.0.1 줄만 빠짐', HBA, drop(/^host\s.*127\.0\.0\.1/), 3, true, 4],
    ['hba ::1 줄만 빠짐', HBA, drop(/^host\s.*::1/), 3, true, 4],
    ['hba 우리 블록만 빠짐(벽이 사라짐)', HBA, (x) => x.replace(OURS, ''), 3, true, 6],
    ['hba 우리 블록의 replication 줄만 빠짐', HBA, drop(/^local replication all peer map/), 3, true, 6],
    ['hba 맨 앞에 막는 줄', HBA, (x) => `host all all all reject\n${x}`, 3, true, 2],
    ['ident 역할 한 줄만 빠짐', IDENT, drop(/"postgres"$/), 3, true, 5],
  ];
  for (const [why, file, how, code, boots, n] of BROKEN) {
    test(`check 가 망가진 설정을 잡는다 · ${why}`, async (t) => {
      const pg = await tempPg(t), f = path.join(pg.data, file);
      assert.equal(pg.wall(['wall', '--apply']).code, 0);
      const good = pg.wall(['check']);
      assert.equal(good.code, 0, good.out);
      if (how === null) fs.rmSync(f);
      else if (typeof how === 'number') fs.chmodSync(f, how);
      else { const was = fs.readFileSync(f, 'utf8'), now = how(was); assert.notEqual(now, was); fs.writeFileSync(f, now); }
      const r = pg.wall(['check']);
      assert.equal(r.code, code, r.out);
      if (code === 3) {
        assert.equal(r.out.match(/✓ 본 계정/g).length, 6, '접속만 봐서는 모른다');
        assert.match(r.out, /✗ 설정 파일 · 틀리거나 빠진 줄 \d/);
      }
      if (boots === undefined) return;
      const up = run('pg_ctl', ['restart', '-w', '-D', pg.data, '-l', path.join(pg.dir, 'log')]);
      assert.equal(up.code === 0, boots, up.out);
      if (boots) assert.equal(six(pg), n);
    });
  }
  test('멀쩡한 다른 모양의 설정은 틀렸다고 하지 않는다', async (t) => {
    const pg = await tempPg(t);
    fs.writeFileSync(path.join(pg.data, HBA), `local all all trust\nlocal replication all trust\nhost postgres postgres,${ME} localhost trust\nhost all all 10.0.0.0 255.0.0.0 reject\n`);
    assert.equal(run('pg_ctl', ['reload', '-D', pg.data]).code, 0);
    for (const args of [['wall', '--apply'], ['check'], ['undo', '--apply']]) { const r = pg.wall(args); assert.equal(r.code, 0, r.out); }
  });
  test('undo 가 hba 쪽을 못 치우면 짝인 ident 쪽도 남겨 본 계정 접속이 안 끊긴다', async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files();
    assert.equal((await f.wall('', '')).code, 0);
    const walled = pg.files();
    fs.rmSync(path.join(pg.dir, 'awks'));
    const r = pg.wall(['undo', '--apply'], { ...f.env, AT: 'write1', ACT: 'fail' });
    assert.equal(r.code, 4, r.out);
    assert.match(r.out, /남은 것 1개:\n.*pg_hba\.conf 안의 우리 줄/);
    assert.deepEqual(pg.files(), walled);
    assertRestarts(pg);
    assert.equal(pg.wall(['undo', '--apply'], f.env).code, 0);
    assertBack(pg, f, before);
  });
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
  for (const at of ['pf', 'write1', 'write2']) for (const [key, byte, sig] of [['Ctrl-\\', '1c', 'QUIT'], ['Ctrl-C', '03', 'INT']]) test(`진짜 터미널에서 ${key} 를 눌러도 되돌리고 화면에 알려 준다 · ${at}`, async (t) => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files();
    const py = 'import os,pty,sys,time\np,fd=pty.fork()\nif p==0: os.execvp("bash",["bash"]+sys.argv[3:])\nend=time.time()+30\nwhile not os.path.exists(sys.argv[1]) and time.time()<end: time.sleep(.05)\nos.write(fd,bytes.fromhex(sys.argv[2]))\nwhile True:\n  try: d=os.read(fd,4096)\n  except OSError: break\n  if not d: break\n  os.write(1,d)\ns=os.waitpid(p,0)[1]\nsys.exit(os.WEXITSTATUS(s) if os.WIFEXITED(s) else 99)';
    const r = await runSide('python3', ['-c', py, path.join(pg.dir, 'here'), byte, ...f.argv], { ...pg.env, ...f.env, AT: at, ACT: 'wait' });
    assert.equal(r.code, 3, r.out);
    assertBack(pg, f, before);
    assertRestarts(pg);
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

// 아무 때나 신호 1~4개. 일꾼마다 임시 서버 하나를 쓰고, 한 번이 끝날 때마다 파일이 글자까지 원래대로(또는 벽이 다 선 채 0)인지 본다.
// 바꾸기 시작한 뒤에 온 것만 600번 센다(WALL_FUZZ 로 바꿈). 고장 신호는 뺀다(안내 ③-나).
test('아무 때나 신호가 여러 개 와도 설정 파일이 안 망가지고 말없이 끝나지 않는다', { skip }, async (t) => {
  const RUNS = Number(process.env.WALL_FUZZ ?? 600), WORKERS = 8, CLOSE = ENDING.filter((n) => !FAULT.includes(n) && `SIG${n}` in os.constants.signals);
  const bad = [], tally = { 되돌림: 0, '바꾸기 전에 끝남': 0, '벽이 섬': 0 };
  const counted = () => tally['되돌림'] + tally['벽이 섬'] + bad.length;
  const pick = (n) => Math.floor(Math.random() * n), nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const pg = await tempPg(t), f = fakes(pg), before = pg.files(), at = (n) => path.join(pg.data, n);
    fs.writeFileSync(path.join(pg.dir, 'bin', 'sleep'), '#!/bin/bash\nexec /bin/sleep 0.05\n', { mode: 0o755 }); // reload 를 기다리는 1초만 줄인다
    while (counted() < RUNS) {
      fs.writeFileSync(path.join(pg.dir, 'sudo.log'), '');
      for (const n of ['sim-e2e-wall.log', 'pg_hba.conf.before-sim-e2e-wall', 'pg_ident.conf.before-sim-e2e-wall']) fs.rmSync(at(n), { force: true });
      const p = spawn('bash', f.argv, { detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...pg.env, ...f.env, AT: '', ACT: '' } });
      let out = '', ended = false, ready;
      const changing = new Promise((ok) => { ready = ok; });
      for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { out += d; if (/✓ 설정 파일/.test(out)) ready(); });
      const end = new Promise((ok) => p.on('close', (code, signal) => { ended = true; ready(); ok({ code, signal }); }));
      const sent = [], send = async () => {
        if (pick(8)) { await changing; await nap(pick(pick(2) ? 150 : 700)); } else await nap(pick(900));
        for (let k = 1 + pick(4); k > 0 && !ended; k--) {
          const sig = CLOSE[pick(CLOSE.length)], group = pick(2) === 1;
          try { process.kill(group ? -p.pid : p.pid, `SIG${sig}`); sent.push(group ? `${sig}(묶음)` : sig); } catch { /* 막 끝남 */ }
          if (pick(2)) await nap(pick(6));
        }
      };
      const [{ code, signal }] = await Promise.all([end, send()]);
      const now = pg.files(), same = now.every((x, i) => x === before[i]), log = fs.existsSync(at('sim-e2e-wall.log')) ? f.log() : '', sudo = f.sudo();
      const copies = fs.readdirSync(pg.data).filter((n) => n.endsWith('.before-sim-e2e-wall')).every((n) => fs.readFileSync(at(n), 'utf8') === before[n.startsWith('pg_hba') ? 0 : 1]);
      const noTmp = !fs.readdirSync(pg.data).some((n) => n.endsWith('.sim-e2e-tmp')), told = /되돌린다[\s\S]*벽을 치움/.test(log);
      let kind = null;
      if (same && copies && noTmp && code === 3 && told && /-F rules/.test(sudo)) kind = '되돌림';
      else if (same && noTmp && signal && !log && !/tee|pfctl/.test(sudo)) kind = '바꾸기 전에 끝남';
      else if (!same && copies && noTmp && code === 0 && /끝 · 벽이 섰다/.test(out)) kind = '벽이 섬';
      if (kind) tally[kind]++;
      else bad.push({ sent, code, signal, same, copies, noTmp, told, out: out.slice(-600) });
      // 다음 번이 깨끗한 데서 시작하게 — 망가진 것이 뒤의 셈을 흐리지 않는다
      if (!same) { ['pg_hba.conf', 'pg_ident.conf'].forEach((n, i) => fs.writeFileSync(at(n), before[i])); run('pg_ctl', ['reload', '-s', '-D', pg.data]); }
      for (const n of fs.readdirSync(pg.data)) if (n.endsWith('.sim-e2e-tmp')) fs.rmSync(at(n));
    }
    assertRestarts(pg);
  }));
  t.diagnostic(`신호 연습 ${counted()}번 · ${JSON.stringify(tally)} · 어긋남 ${bad.length}`);
  assert.deepEqual(bad, []);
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
