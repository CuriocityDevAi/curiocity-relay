// scripts/test/imac-hub-install.test.mjs · M2-1212-I
// 가짜 HOME + 가짜 launchctl/gh/claude + 로컬 bare 저장소로 설치 스크립트를 실제로 돌린다. 실기기 launchd·GitHub 무접촉.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const SH = join(SCRIPTS, 'imac-hub-install.sh');
const skip = process.platform !== 'darwin' && 'macOS 전용';

function setup(t, { ghOk = true } = {}) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'imac-install-')));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const bin = join(home, '.local', 'bin');
  mkdirSync(bin, { recursive: true });
  const put = (name, body) => { writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`); chmodSync(join(bin, name), 0o755); };
  put('gh', `[[ "$1 $2" == "auth status" ]] && exit ${ghOk ? 0 : 1}; exit 0`);
  put('claude', 'echo fake');
  put('pnpm', 'echo 9');
  put('psql', 'exit 0');
  put('pg_isready', 'exit 0');
  put('df', 'echo h; echo "x 1 1 95 1"');
  put('launchctl', `echo "$@" >> "$HOME/launchctl.log"
case "$1" in print) [[ -e "$HOME/.loaded" ]];; bootstrap) touch "$HOME/.loaded"; echo "device=imac · 맡은 허브=r0" >> "$HOME/.hub-runner/launchd.err.log";; bootout) rm -f "$HOME/.loaded";; esac`);
  mkdirSync(join(home, 'Library/Caches/ms-playwright/chromium-1'), { recursive: true });
  const org = join(home, 'remote');
  const env = { HOME: home, PATH: '/usr/bin:/bin', IMAC_HUB_FORCE: '1' };
  writeFileSync(join(home, '.gitconfig'), `[url "file://${org}/"]\n\tinsteadOf = https://github.com/CuriocityDevAi/\n[user]\n\tname = t\n\temail = t@t\n[init]\n\tdefaultBranch = main\n`);
  for (const repo of ['curiocity-relay', 'storeport', 'agilo-medusa-pos-fork']) {
    const seed = join(home, 'seed', repo);
    mkdirSync(seed, { recursive: true });
    if (repo === 'curiocity-relay') {
      cpSync(SCRIPTS, join(seed, 'scripts'), { recursive: true, filter: (p) => !/node_modules|scripts\/(test|__tests__|ci-watch)/.test(p) });
      mkdirSync(join(seed, 'status'));
      writeFileSync(join(seed, 'status/runner-config.json'), '{"shared_hubs":["r0"],"hubs":{}}');
    } else writeFileSync(join(seed, 'README.md'), repo);
    const g = (...a) => execFileSync('git', a, { cwd: seed, env, stdio: 'pipe' });
    g('init', '-q'); g('add', '-A'); g('commit', '-qm', 'init');
    execFileSync('git', ['clone', '-q', '--bare', seed, join(org, `${repo}.git`)], { env, stdio: 'pipe' });
  }
  const run = (mode) => { const r = spawnSync('/bin/bash', [SH, ...(mode ? [mode] : [])], { env, encoding: 'utf8', timeout: 120_000 }); return { code: r.status, out: r.stdout + r.stderr }; };
  return { home, run };
}

test('--check 는 아무것도 만들지 않는다', { skip }, (t) => {
  const { home, run } = setup(t);
  const r = run('--check');
  assert.equal(r.code, 1, r.out);
  assert.ok(!existsSync(join(home, '.hub-runner')) && !existsSync(join(home, 'projects')), r.out);
});

test('기본(--dry-run) = 준비만 · 두 번 돌려도 같음 · --load 로 켜고 --off 로 끈다', { skip }, (t) => {
  const { home, run } = setup(t);
  const r = run();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /빠진 것 0개[\s\S]*러너는 꺼져 있음/);
  assert.ok(!existsSync(join(home, 'Library/LaunchAgents')), 'LaunchAgents 에 두면 재부팅 때 켜진다');
  assert.ok(!existsSync(join(home, '.loaded')));
  const cfgPath = join(home, '.hub-runner/config.json');
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  assert.deepEqual([cfg.device, cfg.hubs_only, cfg.display], ['imac', ['r0'], 'background']);
  assert.ok(lstatSync(join(home, '.hub-runner/bin/hub-runner.mjs')).isSymbolicLink());
  writeFileSync(cfgPath, JSON.stringify({ ...cfg, kept: true }, null, 2));
  assert.equal(run().code, 0);
  assert.match(readFileSync(cfgPath, 'utf8'), /"kept": true/);
  const l = run('--load');
  assert.equal(l.code, 0, l.out); assert.match(l.out, /켜짐 · R0 = iMac/);
  assert.match(run('--load').out, /이미 켜져 있음/);
  const off = run('--off');
  assert.equal(off.code, 0, off.out);
  assert.deepEqual(readdirSync(join(home, 'Library/LaunchAgents')), []);
});

test('GitHub 로그인이 안 돼 있으면 Kyu 가 칠 한 줄을 내고 켜지 않는다', { skip }, (t) => {
  const { home, run } = setup(t, { ghOk: false });
  const r = run('--load');
  assert.equal(r.code, 1);
  assert.match(r.out, /\$ gh auth login/);
  assert.ok(!existsSync(join(home, '.loaded')));
});

test('이미 있던 relay 폴더는 건드리지 않고 따로 받는다', { skip }, (t) => {
  const { home, run } = setup(t);
  const old = join(home, 'projects/curiocity-relay');
  mkdirSync(join(old, '.git'), { recursive: true });
  writeFileSync(join(old, 'mine.txt'), 'x');
  const r = run();
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(readdirSync(old).sort(), ['.git', 'mine.txt']);
  assert.ok(existsSync(join(home, 'hub-r0/curiocity-relay/.git/hub-runner-owned')));
});
