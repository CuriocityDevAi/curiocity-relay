// M2-1213-AC: 명령 목록 = 실제 분기 · 자리별 cmds · 텔레그램 · 설치(임시 HOME) · air status (가짜 명령)
// 실행: node --test scripts/__tests__/cmds.test.mjs   (Air · 봇 · 진짜 ~/.zshrc 무접촉)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseCommand } from '../ds-core.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CMDS = path.join(SCRIPTS, 'cmds/cmds.sh');
const LIST = path.join(SCRIPTS, 'cmds/commands.txt');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cmds-'));
for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB']) delete process.env[k]; // 허브 안에서 돌려도 같은 결과
const sh = (args, env = {}) => spawnSync('bash', args, { env: { ...process.env, ...env }, encoding: 'utf8', input: '' });
const rows = fs.readFileSync(LIST, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => { const [name, places, desc] = l.split('|').map((x) => x.trim()); return { name, places: places.split(/\s+/), desc }; });
/** 터미널 명령의 글 — on 은 줄마다 시각이 붙어야 하고(R0-1219-JP) 나머지는 그대로 */
const said = (r, a) => { if (a !== 'on') return r.stdout; assert.match(r.stdout, /^(\[[\w.-]+\] \d\d:\d\d:\d\d [^\n]*\n)+$/); return r.stdout.replace(/^\[[\w.-]+\] \d\d:\d\d:\d\d /gm, ''); };
const PLACES = ['mbp', 'air', 'imac', 'telegram'];
const shownIn = (out, r) => out.split('\n').some((l) => l.trim().startsWith(r.name) && l.includes(r.desc));

test('목록의 모든 줄 = 함수, 모든 함수 = 목록의 줄', () => {
  assert.equal(sh([CMDS, '--check']).status, 0);
  const src = fs.readFileSync(CMDS, 'utf8');
  const fns = [...src.matchAll(/^do_(\w+)\(\)/gm)].map((m) => m[1]).sort();
  assert.deepEqual(fns, rows.map((r) => r.name.replaceAll(' ', '_')).sort());
  for (const r of rows) { assert.ok(r.desc, r.name); for (const p of r.places) assert.ok(PLACES.includes(p), `${r.name}: ${p}`); }
});
test('어긋나면 --check 가 잡는다 (줄 추가 · 줄 삭제)', () => {
  const d = tmp(), f = path.join(d, 'l.txt'), src = fs.readFileSync(LIST, 'utf8');
  fs.writeFileSync(f, src + 'air fly | air | 없는 동작\n'); assert.equal(sh([CMDS, '--check'], { CMDS_LIST: f }).status, 1);
  fs.writeFileSync(f, src.replace(/^tower.*\n/m, '')); assert.equal(sh([CMDS, '--check'], { CMDS_LIST: f }).status, 1);
  const r = sh([CMDS, 'tower'], { CMDS_LIST: f, CMDS_PLACE: 'mbp', CMDS_DRY: '1' });
  assert.equal(r.status, 2); assert.doesNotMatch(r.stdout, /RUN/);
});
test('모든 명령 × 모든 자리: 적힌 자리에서만 실행되고 cmds 에도 그만큼만 보인다', () => {
  for (const p of PLACES) {
    const shown = sh([CMDS, 'cmds'], { CMDS_PLACE: p }).stdout;
    for (const r of rows) {
      const out = sh([CMDS, ...r.name.split(' ')], { CMDS_PLACE: p, CMDS_DRY: '1' });
      const here = r.places.includes(p);
      assert.equal(/^RUN /.test(out.stdout), here, `${r.name} @${p}`);
      assert.equal(out.status === 0, here);
      assert.equal(shownIn(shown, r), here, `cmds 표시 ${r.name} @${p}`);
    }
  }
});
test('모르는 기기 = 전부 + 안내 · 대상만 = 동작 목록 · 대문자 허용', () => {
  const u = sh([CMDS, 'cmds'], { CMDS_PLACE: 'unknown' }).stdout;
  for (const r of rows) assert.ok(shownIn(u, r)); assert.match(u, /몰라 전부/);
  const a = sh([CMDS, 'air'], { CMDS_PLACE: 'mbp' }); assert.equal(a.status, 0);
  assert.match(a.stdout, /air status[\s\S]*air sleep[\s\S]*air awake/); assert.doesNotMatch(a.stdout, /tower/);
  assert.match(sh([CMDS, 'Air', 'STATUS'], { CMDS_PLACE: 'mbp', CMDS_DRY: '1' }).stdout, /RUN air_status @mbp/);
});
test('기기 이름으로 자리 판단', () => {
  const d = tmp();
  for (const [h, p] of [['AIR-M1', 'air'], ['IMAC-M1', 'imac'], ['MBP-M1', 'mbp'], ['Youngkyus-MacBook-Pro', 'mbp'], ['weird', 'unknown']]) {
    fs.writeFileSync(path.join(d, 'hostname'), `#!/bin/sh\necho ${h}\n`, { mode: 0o755 });
    assert.equal(sh([CMDS, '--place'], { PATH: `${d}:${process.env.PATH}`, CMDS_PLACE: '' }).stdout.trim(), p, h);
  }
});
test('텔레그램: 허용 목록 · 해석 · ds 줄은 ds.sh 해석과 같다', () => {
  const acc = path.join(tmp(), 'access.json'); fs.writeFileSync(acc, JSON.stringify({ allowFrom: ['77'] }));
  const tg = (from, text) => sh([CMDS, 'tg', '--from', from, text], { CMDS_ACCESS: acc, CMDS_DRY: '1' });
  assert.match(tg('77', ' Air  Status ').stdout, /RUN air_status @telegram/);
  assert.match(tg('77', '/cmds').stdout, /RUN cmds @telegram/);
  const no = tg('88', 'air status'); assert.equal(no.status, 5); assert.equal(no.stdout, '');
  assert.equal(tg('77', '오늘 뭐 했어').status, 4);
  const s = tg('77', 'air sleep'); assert.equal(s.status, 2); assert.doesNotMatch(s.stdout, /RUN/); assert.match(s.stdout, /텔레그램에서는 안 먹는/);
  const ds = rows.filter((r) => r.name.startsWith('ds ') && !r.name.startsWith('ds watch') && !r.name.startsWith('ds sync') && !r.name.startsWith('ds app')).map((r) => r.name.slice(3)).sort();
  assert.deepEqual(ds, ['anchor off', 'anchor on', 'off', 'on', 'point off', 'point on', 'status', 'wing off', 'wing on']);
  const parsed = (a) => (a === 'status' ? a : /^o/.test(a) ? `all-${a}` : `unit-${a.split(' ')[1]} ${a.split(' ')[0]}`);
  for (const a of ds) assert.equal(parseCommand(`ds ${a}`), parsed(a), a);
  const prompt = fs.readFileSync(path.join(SCRIPTS, 'tg-session.sh'), 'utf8');
  assert.match(prompt, /bash \$cmds tg --from <user_id> '<받은 글>'/);
});

// M2-1217-K: ds watch on|off|status → ~/.peer-watch-relay/scripts/ds.sh watch <인자> (HOME=임시 · 가짜 ds.sh · 진짜 감시 장치 무접촉)
test('ds watch: 가짜 ds.sh 에 인자를 그대로 넘긴다 · 종료 코드도 그대로', () => {
  const home = tmp(), d = path.join(home, '.peer-watch-relay/scripts'), log = path.join(home, 'args.log');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'ds.sh'), `echo "$*" >> "${log}"\necho "가짜: $*"\n[ "$2" = status ] && exit 3\nexit 0\n`);
  for (const a of ['off', 'on', 'status']) {
    const r = sh([CMDS, 'ds', 'watch', a], { HOME: home, CMDS_PLACE: 'air' });
    assert.equal(r.status, a === 'status' ? 3 : 0, a); assert.equal(said(r, a), `가짜: watch ${a}\n`, a);
  }
  assert.equal(fs.readFileSync(log, 'utf8'), 'watch off\nwatch on\nwatch status\n');
  assert.match(sh([CMDS, 'DS', 'Watch', 'Status'], { HOME: home, CMDS_PLACE: 'air' }).stdout, /가짜: watch status/);
});
test('ds watch: ds.sh 가 없으면 설치 안내 한 줄 · 종료 1 · 다른 자리 = 안 먹음', () => {
  const home = tmp();
  for (const a of ['off', 'on', 'status']) {
    const r = sh([CMDS, 'ds', 'watch', a], { HOME: home, CMDS_PLACE: 'air' });
    assert.equal(r.status, 1, a);
    assert.equal(said(r, a), '감시 장치가 이 기기에 설치돼 있지 않아요 · 설치 = bash scripts/sim-channel-watch-install.sh --load\n');
  }
  const m = sh([CMDS, 'ds', 'watch', 'off'], { HOME: home, CMDS_PLACE: 'mbp' });
  assert.equal(m.status, 2); assert.match(m.stdout, /맥북프로에서는 안 먹는/);
  assert.match(fs.readFileSync(path.join(SCRIPTS, 'sim-channel-watch-install.sh'), 'utf8'), /상태 ds watch status/);
});

// M2-1217-AI: ds sync on|off|status → ~/.peer-watch-relay/scripts/ds.sh sync <인자> (HOME=임시 · 가짜 ds.sh · 진짜 ledger-sync 무접촉)
//   AG 리포트 발견 2: PATH 의 ds(cmds.sh)가 sync 를 몰라 plist · 로그의 "끄기 ds sync off" 가 안 먹던 것
const fakeDs = (home, log) => {
  const d = path.join(home, '.peer-watch-relay/scripts'); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'ds.sh'), `echo "$*" >> "${log}"\necho "가짜: $*"\n[ "$2" = status ] && exit 3\nexit 0\n`);
};
test('ds sync: Air 에서 가짜 ds.sh 에 sync <인자>를 그대로 넘긴다 · 종료 코드도 그대로', () => {
  const home = tmp(), log = path.join(home, 'args.log'); fakeDs(home, log);
  for (const a of ['off', 'on', 'status']) {
    const r = sh([CMDS, 'ds', 'sync', a], { HOME: home, CMDS_PLACE: 'air' });
    assert.equal(r.status, a === 'status' ? 3 : 0, a); assert.equal(said(r, a), `가짜: sync ${a}\n`, a);
  }
  assert.equal(fs.readFileSync(log, 'utf8'), 'sync off\nsync on\nsync status\n');
  assert.match(sh([CMDS, 'DS', 'Sync', 'OFF'], { HOME: home, CMDS_PLACE: 'air' }).stdout, /가짜: sync off/);
});
test('ds sync: 텔레그램(tg 분기)도 같은 길 · 허용 밖 = 안 넘김', () => {
  const home = tmp(), log = path.join(home, 'args.log'); fakeDs(home, log);
  const acc = path.join(home, 'access.json'); fs.writeFileSync(acc, JSON.stringify({ allowFrom: ['77'] }));
  const tg = (from, text) => sh([CMDS, 'tg', '--from', from, text], { HOME: home, CMDS_ACCESS: acc });
  for (const a of ['off', 'on', 'status']) {
    const r = tg('77', `ds sync ${a}`); assert.equal(r.status, a === 'status' ? 3 : 0, a); assert.equal(r.stdout, `가짜: sync ${a}\n`);
  }
  assert.equal(tg('77', ' DS  Sync Off. ').stdout, '가짜: sync off\n');
  assert.equal(tg('88', 'ds sync off').status, 5);
  assert.equal(fs.readFileSync(log, 'utf8'), 'sync off\nsync on\nsync status\nsync off\n', '허용 밖 글은 ds.sh 까지 안 감');
});
test('ds sync: ds.sh 가 없으면 설치 안내 한 줄 · 종료 1 · 맥북프로 = 안 먹음', () => {
  const home = tmp();
  for (const a of ['off', 'on', 'status']) {
    const r = sh([CMDS, 'ds', 'sync', a], { HOME: home, CMDS_PLACE: 'air' });
    assert.equal(r.status, 1, a);
    assert.equal(said(r, a), '원장 자동 동기화가 이 기기에 설치돼 있지 않아요 · 설치 = bash scripts/ledger-sync-install.sh --load\n');
  }
  const m = sh([CMDS, 'ds', 'sync', 'off'], { HOME: home, CMDS_PLACE: 'mbp' });
  assert.equal(m.status, 2); assert.match(m.stdout, /맥북프로에서는 안 먹는/);
});
test('ds sync: 안내 문구(설치 스크립트 · ledger-sync · ds.sh)의 "ds sync off" 가 가리키는 길이 실제로 있다', () => {
  for (const f of ['ledger-sync-install.sh', 'ledger-sync.mjs']) assert.match(fs.readFileSync(path.join(SCRIPTS, f), 'utf8'), /ds sync off/, f);
  assert.match(fs.readFileSync(path.join(SCRIPTS, 'ds.sh'), 'utf8'), /"\$\{1:-\}" == sync \]\]; then exec bash "\$\(dirname "\$SELF"\)\/ledger-sync-install\.sh"/);
  for (const a of ['on', 'off', 'status']) assert.ok(rows.some((r) => r.name === `ds sync ${a}` && r.places.includes('air') && r.places.includes('telegram')), a);
});

const INSTALL = path.join(SCRIPTS, 'cmds/install.sh');
const install = (home, place) => sh([INSTALL, ...(place ? [place] : [])], { HOME: home, CMDS_BASE: `file://${SCRIPTS}` });
test('설치: 옛 이름만 주석 · 나머지 그대로 · 두 번 돌려도 같음 · 새 이름이 먹는다', () => {
  const home = tmp(), rc = path.join(home, '.zshrc');
  const keep = ["alias ll='ls -l'", "alias airport='x'", "alias hubs-live='y'", 'hvl() { echo live; }', "alias gs='git status' # hubs", "alias hubs='z'; alias mine='q'"];
  fs.writeFileSync(rc, [keep[0], "alias airstat='bash ~/bin/air-status.sh'", "alias mbp-sleep='a'; alias mbp-awake='b'", keep[1], keep[2],
    'hv() { echo view; }', keep[3], 'hubview() {', '  echo "$1"', '}', keep[4], keep[5]].join('\n'));
  const r = install(home, 'mbp'); assert.equal(r.status, 0, r.stdout + r.stderr);
  const s = fs.readFileSync(rc, 'utf8');
  for (const k of keep) assert.ok(s.split('\n').includes(k), k);
  assert.match(r.stdout, /건드리지 않은 줄 — 직접 확인하세요/);
  for (const o of ['alias airstat', 'alias mbp-sleep', 'hv()', 'hubview()', '  echo "$1"', '}']) assert.ok(s.includes(`# [cmds 옛 이름] ${o}`), o);
  assert.match(r.stdout, /끼어들기 명령은 .*hubs-live hvl/); assert.match(r.stdout, /맥북프로에서 먹는 명령/);
  const baks = () => fs.readdirSync(home).filter((f) => f.startsWith('.zshrc.bak-cmds-')).length;
  assert.equal(baks(), 1);
  assert.equal(install(home, 'mbp').status, 0); assert.equal(fs.readFileSync(rc, 'utf8'), s); assert.equal(baks(), 1);
  const z = spawnSync('zsh', ['-ic', 'air status; hub m1; whence -w airstat hubview'], { env: { ...process.env, HOME: home, ZDOTDIR: home, CMDS_DRY: '1', CMDS_PLACE: 'mbp' }, encoding: 'utf8', input: '' });
  if (!z.error) { assert.match(z.stdout, /RUN air_status @mbp\nRUN hub_m1 @mbp/); assert.match(z.stdout, /airstat: none\nhubview: none/); }
});
test('설치: 자리 안 적음 · 파일 못 받음 · 표시 줄 깨짐 = 아무것도 안 바꿈', () => {
  const home = tmp(), rc = path.join(home, '.zshrc'); fs.writeFileSync(rc, "alias airstat='x'\n");
  assert.equal(install(home).status, 2);
  assert.equal(sh([INSTALL, 'mbp'], { HOME: home, CMDS_BASE: 'file:///nope' }).status, 1);
  assert.equal(fs.readFileSync(rc, 'utf8'), "alias airstat='x'\n"); assert.ok(!fs.existsSync(path.join(home, '.curiocity-cmds')));
  fs.writeFileSync(rc, '# >>> curiocity cmds >>>\nalias a=b\n'); assert.equal(install(home, 'mbp').status, 1);
  assert.equal(fs.readFileSync(rc, 'utf8'), '# >>> curiocity cmds >>>\nalias a=b\n');
});

// hub live — 끼어들기 (M1-1213-AJ)
const LIVE_MSG = '끼어드는 중 — 치는 글자가 허브에 들어갑니다 · 나가기 Ctrl-b 다음 d';
function fakes(host) {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'hostname'), `#!/bin/sh\necho ${host}\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(d, 'ssh'), '#!/bin/sh\necho "SSH $*"\n', { mode: 0o755 });
  return { PATH: `${d}:${process.env.PATH}`, AIR_HOST: 'air' };
}
test('hub live: 틀린 · 빠진 허브 이름 = 쓸 수 있는 이름 한 줄 · 접속 안 함', () => {
  for (const a of [['m9'], [], ['m1', 'x'], ['all']]) {
    const r = sh([CMDS, 'hub', 'live', ...a], { ...fakes('mbp'), CMDS_PLACE: 'mbp' });
    assert.equal(r.status, 2, a.join(' '));
    assert.equal(r.stdout, '쓰는 법: hub live <허브> — 쓸 수 있는 허브: m0 m1 m2 m3 r0\n');
  }
});
test('hub live: 맥북프로 = ssh 로 Air · Air = ssh 없이 바로 · 다른 자리 = 안 먹음', () => {
  for (const h of ['m0', 'm1', 'm2', 'm3', 'r0']) {
    const r = sh([CMDS, 'Hub', 'LIVE', h.toUpperCase()], { ...fakes('mbp'), CMDS_PLACE: 'mbp' });
    assert.equal(r.status, 0, r.stderr); assert.ok(r.stdout.startsWith(`${LIVE_MSG}\nSSH -o ConnectTimeout=10 -t air `), r.stdout);
    assert.ok(r.stdout.includes(`exec /opt/homebrew/bin/tmux -u attach -t '=hub-${h}'`)); assert.doesNotMatch(r.stdout, /attach -r/); assert.ok(r.stdout.includes('export TERM=xterm-256color; '));
  }
  assert.match(sh([CMDS, 'hub', 'live', 'm1'], { CMDS_PLACE: 'air', CMDS_DRY: '1' }).stdout, /RUN hub_live m1 @air/);
  for (const p of ['imac', 'telegram']) { const r = sh([CMDS, 'hub', 'live', 'm1'], { CMDS_PLACE: p, CMDS_DRY: '1' }); assert.equal(r.status, 2); assert.doesNotMatch(r.stdout, /RUN/); }
});
// 진짜 tmux — 따로 띄운 시험용 서버(TMUX_TMPDIR)의 hub-m1 에만 붙는다. 실제 허브 세션 무접촉.
const TM = '/opt/homebrew/bin/tmux';
test('hub live: 시험용 tmux 세션에 끼어들면 친 글자가 들어가고 Ctrl-b d 로 나와도 세션이 남는다', { skip: !(fs.existsSync(TM) && fs.existsSync('/usr/bin/expect')) }, () => {
  const d = fs.mkdtempSync('/tmp/hl-'), got = path.join(d, 'got');
  const env = { ...process.env, TMUX_TMPDIR: d, TERM: 'unknown-term', LANG: 'C', LC_ALL: 'C', CMDS_PLACE: 'air' };
  delete env.TMUX;
  const tm = (...a) => spawnSync(TM, a, { env, encoding: 'utf8' });
  try {
    assert.equal(tm('-f', '/dev/null', 'new-session', '-d', '-s', 'hub-m1', `cat > ${got}`).status, 0);
    // 기다리는 동안에도 화면 출력을 계속 읽어야 tmux 가 멈추지 않는다 (sleep 대신 expect timeout)
    const x = `proc drain {s} { global timeout; set timeout $s; expect { timeout {} eof {} -re . { exp_continue -continue_timer } } }\nspawn -noecho bash ${CMDS} hub live m1\ndrain 3\nsend "typed-by-live\\r"\ndrain 2\nsend "\\002"\ndrain 1\nsend "d"\nset timeout 10\nexpect { eof {} timeout { exit 7 } }\n`;
    const r = spawnSync('expect', ['-c', x], { env, encoding: 'utf8', timeout: 30000 });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(fs.readFileSync(got, 'utf8'), /typed-by-live/, r.stdout);
    assert.ok(r.stdout.split(LIVE_MSG).length >= 3, '시작 줄 + 허브 화면 안의 같은 줄'); assert.match(r.stdout, /detached/);
    assert.equal(tm('has-session', '-t', '=hub-m1').status, 0);
    // 보기(hub m1)도 모르는 TERM 창에서 "세션 없음" 이라고 하지 않는다
    const v = spawnSync('expect', ['-c', `set timeout 3\nspawn -noecho bash ${CMDS} hub m1\nexpect timeout {} eof {exit 7}`], { env, encoding: 'utf8', timeout: 30000 });
    assert.equal(v.status, 0, v.stdout); assert.doesNotMatch(v.stdout, /없음|unsuitable/);
    // sh() 는 바깥 TMUX 를 물려받으므로 여기선 쓰지 않는다 (진짜 서버로 감)
    const no = spawnSync('bash', [CMDS, 'hub', 'live', 'm2'], { env, encoding: 'utf8', input: '' }); assert.equal(no.status, 1); assert.match(no.stdout, /tmux 세션 hub-m2 없음/);
  } finally { tm('kill-server'); fs.rmSync(d, { recursive: true, force: true }); }
});

// air status — 가짜 명령으로 정상 / 전부 나쁨 / 전부 못 읽음
function air(kind, args) {
  const h = tmp(), b = path.join(h, 'bin'); fs.mkdirSync(b); fs.mkdirSync(path.join(h, '.hub-runner'));
  const now = Math.floor(Date.now() / 1000), ok = kind === 'ok';
  const put = (n, body) => fs.writeFileSync(path.join(b, n), `#!/bin/bash\n${kind === 'dead' ? 'exit 1' : body}\n`, { mode: 0o755 });
  put('sysctl', `case "$2" in kern.boottime) echo "{ sec = ${now - 90000}, usec = 1 } x";; vm.loadavg) echo "{ 1.0 ${ok ? '2.5' : '40.1'} 3.0 }";; hw.ncpu) echo 8;; *level) echo ${ok ? 1 : 4};; vm.swapusage) echo "total = 9M  used = ${ok ? '512.00' : '9000.00'}M  free = 1M";; esac`);
  put('pmset', `case "$*" in "-g batt") echo "Now drawing from '${ok ? 'AC' : 'Battery'} Power'"; echo " -InternalBattery-0 (id=1)	${ok ? '79%; AC attached; not charging' : '15%; discharging'} present: true";; "-g therm") echo "${ok ? 'Note: No thermal warning level has been recorded' : 'CPU_Speed_Limit = 60'}";; -g) echo " SleepDisabled		${ok ? 1 : 0}";; esac`);
  put('batt', `echo "  Upper limit: ${ok ? 80 : 100}%"`);
  put('memory_pressure', `echo "System-wide memory free percentage: ${ok ? 67 : 5}%"`);
  put('df', `echo H; echo "/dev/x 1 1 $((${ok ? 85 : 3}*1048576)) 59% x"`);
  put('ps', 'printf " 50.0 /a/b/node\\n 10.0 /x/My App\\n"');
  put('pgrep', ok ? 'echo 1' : 'exit 1'); put('pg_isready', ok ? 'exit 0' : 'exit 2');
  put('git', `echo ${now - (ok ? 30 : 7200)}`);
  put('tmux', (ok ? ['m0', 'm1', 'm2', 'm3', 'r0'] : ['m0']).map((x) => `echo "hub-${x}|${x} idle"`).join('\n'));
  put('tailscale', `echo '"BackendState": "${ok ? 'Running' : 'Stopped'}",'; echo '"Online": ${ok},'`);
  if (kind !== 'dead') {
    fs.writeFileSync(path.join(h, '.hub-runner/launchd.err.log'), '[x] 시작 · v8.11.13 · a\n');
    const ds = path.join(h, 'curiocity-live/sim-always-on/relay/scripts'); fs.mkdirSync(ds, { recursive: true });
    fs.writeFileSync(path.join(ds, 'ds.sh'), `echo "${ok ? '꺼짐 · 16:49부터' : '⚠ 켜져 있어야 하는데 응답이 없음'}"\n`);
  }
  const r = sh([path.join(SCRIPTS, 'air-status.sh'), '--local', ...args], { AIR_STATUS_PATH: b, AIR_STATUS_HOME: h });
  assert.equal(r.status, 0, r.stderr); assert.equal(r.stderr, ''); return r.stdout.trimEnd().split('\n');
}
test('air status 정상: 문제 없음 · 요청한 항목 전부', () => {
  const o = air('ok', []); assert.equal(o[1], '문제 없음'); assert.ok(!o.join('\n').includes('⚠'));
  for (const k of ['마지막 부팅', '배터리', '발열', 'CPU', '많이 쓰는 5개: node 50.0% · My App 10.0%', '메모리', '스왑', '저장공간', '잠자기', '러너: v8.11.13', '허브 칸: 5/5', '설계심', 'Postgres', 'Tailscale']) assert.ok(o.join('\n').includes(k), k);
});
test('air status 문제: 맨 위에 모으고 아래 줄에도 표시 · 폰용은 문제 먼저 20줄 안', () => {
  const o = air('bad', []), n = +o[1].match(/문제 (\d+)개/)[1]; assert.equal(n, 12);
  assert.equal(o.slice(2, 2 + n).filter((l) => l.startsWith('  ⚠ ')).length, n); assert.equal(o[2 + n], '---');
  assert.equal(o.slice(3 + n).filter((l) => l.startsWith('⚠ ')).length, n);
  assert.match(o.join('\n'), /없는 칸: m1 m2 m3 r0/); assert.match(o.join('\n'), /충전 제한이 100%/);
  for (const k of ['ok', 'bad', 'dead']) { const s = air(k, ['--short']); assert.ok(s.length <= 20, `${k} ${s.length}`); if (k !== 'ok') assert.match(s[1], /⚠ 문제/); }
});
test('air status 못 읽음: 정상이라고 하지 않는다', () => {
  const o = air('dead', []).join('\n'); assert.match(o, /⚠ 문제 1[0-9]개/); assert.match(o, /배터리: 확인 못함/); assert.match(o, /메모리: 확인 못함/);
});
test('MBP 에서: 스크립트를 ssh 로 흘려보냄 · 안 닿으면 안내', () => {
  const d = tmp(), f = path.join(SCRIPTS, 'air-status.sh');
  fs.writeFileSync(path.join(d, 'ssh'), `#!/bin/bash\necho "ARGS $*"; cmp - "${f}" && echo SAME\n`, { mode: 0o755 });
  const r = sh([f], { PATH: `${d}:${process.env.PATH}` }); assert.match(r.stdout, /ARGS .* air bash -s -- --local \nSAME/);
  fs.writeFileSync(path.join(d, 'ssh'), '#!/bin/bash\nexit 255\n', { mode: 0o755 });
  const x = sh([f], { PATH: `${d}:${process.env.PATH}` }); assert.equal(x.status, 1); assert.match(x.stdout, /닿지 않습니다/);
});

// R0-1219-AV: ds <앱> on|off|status → Air 의 sim-up.mjs (가짜 ssh · 가짜 node · 진짜 설계심 무접촉)
test('ds <앱>: 이름과 문 번호만 넘긴다 · 앱을 안 적은 ds on 은 그대로 · 이상한 글자는 안 넘긴다', () => {
  const dry = (...a) => sh([CMDS, ...a], { CMDS_PLACE: 'mbp', CMDS_DRY: '1' });
  assert.match(dry('ds', 'on').stdout, /^RUN ds_on @mbp/);
  assert.match(dry('ds', 'Some-App', 'on').stdout, /^RUN ds_app_on some-app @mbp/);
  assert.match(dry('ds', 'some-app', 'on', '8443').stdout, /^RUN ds_app_on some-app 8443 @mbp/);
  assert.match(dry('ds', 'watch', 'on').stdout, /air|맥북프로에서는 안 먹는/); assert.doesNotMatch(dry('ds', 'watch', 'on').stdout, /RUN/);
  for (const bad of ['a;b', '$(id)', '../x', 'a b']) { const r = dry('ds', bad, 'on'); assert.equal(r.status, 2, bad); assert.doesNotMatch(r.stdout, /RUN/); }
  const d = tmp(), log = path.join(d, 'ssh.log');
  fs.writeFileSync(path.join(d, 'ssh'), `#!/bin/sh\nprintf '%s\\n' "$@" > "${log}"\n`, { mode: 0o755 });
  const real = (...a) => sh([CMDS, ...a], { CMDS_PLACE: 'mbp', PATH: `${d}:${process.env.PATH}` });
  assert.equal(real('ds', 'some-app', 'on', '8443').status, 0);
  assert.match(fs.readFileSync(log, 'utf8'), /PATH=\S*:\$PATH node ~\/\S+\/scripts\/sim-up\.mjs some-app on 8443$/m);
  assert.equal(real('ds', 'app', 'status').status, 0);
  assert.match(fs.readFileSync(log, 'utf8'), /sim-up\.mjs status$/m);
  fs.rmSync(log); assert.equal(real('ds', 'app', 'on').status, 2); assert.equal(fs.existsSync(log), false);
  assert.equal(real('ds', 'on').status, 0);
  assert.match(fs.readFileSync(log, 'utf8'), /scripts\/ds\.sh on$/m);
});

// M2-1219-DE: 이름으로 켜고 끄기 — Air 의 ds.sh 로 그대로 · 옛 이름은 실행하지 않고 안내
test('ds anchor · point · wing on|off 는 ds.sh 로 · 옛 이름 pos · customer 는 새 이름 한 줄', () => {
  const d = tmp(), log = path.join(d, 'ssh.log');
  fs.writeFileSync(path.join(d, 'ssh'), `#!/bin/sh\nprintf '%s\\n' "$@" > "${log}"\n`, { mode: 0o755 });
  const go = (...a) => { fs.rmSync(log, { force: true }); const r = sh([CMDS, ...a], { CMDS_PLACE: 'mbp', PATH: `${d}:${process.env.PATH}` }); return { ...r, sent: fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : null }; };
  for (const u of ['anchor', 'point', 'wing']) for (const a of ['on', 'off']) assert.match(go('ds', u, a).sent, new RegExp(`scripts/ds\\.sh ${u} ${a}$`, 'm'));
  assert.match(go('ds', 'wing', 'on', '8443').sent, /sim-up\.mjs wing on 8443$/m);
  for (const [old, now] of [['pos', 'anchor'], ['customer', 'point']]) for (const a of [['on'], ['off'], ['status'], []]) {
    const r = go('ds', old, ...a); assert.equal(r.status, 2); assert.equal(r.sent, null); assert.match(r.stdout, new RegExp(`^이름이 바뀌었어요 [^\\n]*ds ${now} on · ds ${now} off\\n$`));
  }
});

// R0-1219-FG: 다른 맥의 허브가 ssh 로 건너가도 "허브가 켬" 이 남는다. 가짜 ssh 가 받은 명령을 새 환경에서 진짜로 돌려 본다.
test('ssh 로 켜기: 허브면 SIM_UP_HUB=1 이 건너가고 사람이면 없다', () => {
  const d = tmp(), log = path.join(d, 'out'), relay = path.join(d, 'curiocity-live/sim-always-on/relay/scripts');
  fs.mkdirSync(relay, { recursive: true });
  fs.writeFileSync(path.join(relay, 'ds.sh'), `echo "ds hub=[$SIM_UP_HUB] $*" >> "${log}"\n`);
  fs.writeFileSync(path.join(relay, 'sim-up.mjs'), `import fs from 'node:fs'; fs.appendFileSync(${JSON.stringify(log)}, 'up hub=[' + (process.env.SIM_UP_HUB ?? '') + '] ' + process.argv.slice(2).join(' ') + '\\n');`);
  fs.writeFileSync(path.join(d, 'ssh'), `#!/bin/bash\nfor last; do :; done\nexec env -i HOME="${d}" PATH="$PATH" bash -c "$last"\n`, { mode: 0o755 });
  const go = (env, ...a) => { fs.rmSync(log, { force: true }); const r = sh([CMDS, ...a], { CMDS_PLACE: 'mbp', PATH: `${d}:${process.env.PATH}`, ...env }); assert.equal(r.status, 0, r.stderr); return fs.readFileSync(log, 'utf8').trim(); };
  assert.equal(go({ HUB_RUNNER_HUB: 'm0' }, 'ds', 'wing', 'on'), 'ds hub=[1] wing on');
  assert.equal(go({ HUB_RUNNER_HUB: 'm0' }, 'ds', 'some-app', 'on'), 'up hub=[1] some-app on');
  assert.equal(go({}, 'ds', 'wing', 'on'), 'ds hub=[] wing on');
  assert.equal(go({}, 'ds', 'some-app', 'on'), 'up hub=[] some-app on');
});

// M1-1219-BC: ds <앱> key — Air 에서 묻고 Air 에 저장한다 (가짜 ssh · 열쇠는 표시 글자)
test('ds <앱> key: 앱 이름만 Air 로 넘기고 묻는 쪽은 Air 다 · 열쇠를 명령에 적으면 넘기지도 되읊지도 않는다', () => {
  const d = tmp(), log = path.join(d, 'ssh.log');
  fs.writeFileSync(path.join(d, 'ssh'), `#!/bin/sh\nprintf '%s\\n' "$@" > "${log}"\n`, { mode: 0o755 });
  const go = (...a) => { fs.rmSync(log, { force: true }); const r = sh([CMDS, ...a], { CMDS_PLACE: 'mbp', PATH: `${d}:${process.env.PATH}` }); return { ...r, sent: fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : null }; };
  const set = go('ds', 'some-app', 'key');
  assert.match(set.sent, /^-t$/m); assert.match(set.sent, /scripts\/cmds\/app-key\.mjs set some-app$/m);
  assert.match(go('ds', 'some-app', 'key', 'off').sent, /app-key\.mjs off some-app$/m);
  assert.match(go('ds', 'some-app', 'key', 'status').sent, /app-key\.mjs status some-app$/m);
  const typed = go('ds', 'some-app', 'key', 'sk-MARKER');
  assert.equal(typed.status, 2); assert.equal(typed.sent, null); assert.doesNotMatch(typed.stdout + typed.stderr, /marker/i); assert.match(typed.stdout, /셸 기록에 남았어요/);
  assert.equal(go('ds', 'app', 'key').status, 2);
  assert.doesNotMatch(sh([CMDS, 'ds', 'some-app', 'key'], { CMDS_PLACE: 'telegram', CMDS_DRY: '1' }).stdout, /RUN/);
});
