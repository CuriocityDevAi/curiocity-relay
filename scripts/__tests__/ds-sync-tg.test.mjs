// M2-1217-AL (R0-1217-AR blocker 1): 텔레그램 봇이 실제로 쓰는 길 = ds.sh tg (tg-session.sh write_ds_prompt)
//   'ds sync off|on|status' 가 help 로 빠지지 않고 터미널 'ds.sh sync' 와 같은 길(ledger-sync-install.sh)로 간다.
//   임시 HOME · 임시 SIM_DS_ACCESS · 가짜 launchctl(PATH 앞) — 진짜 launchd · ~/.hub-runner · 봇 무접촉.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseCommand } from '../ds-core.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DS = path.join(SCRIPTS, 'ds.sh');

function rig(launchdLoaded = false) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-sync-tg-'));
  const home = path.join(dir, 'home'), bin = path.join(dir, 'bin');
  fs.mkdirSync(home); fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'launchctl'), `#!/bin/sh\necho "$@" >> "${dir}/launchctl.log"\nexit ${launchdLoaded ? 0 : 1}\n`, { mode: 0o755 });
  const access = path.join(dir, 'access.json');
  fs.writeFileSync(access, JSON.stringify({ dmPolicy: 'allowlist', allowFrom: ['111'] }));
  const env = { ...process.env, HOME: home, SIM_DS_ACCESS: access, PATH: `${bin}:${process.env.PATH}` };
  delete env.LEDGER_SYNC_STATE;
  const off = path.join(home, '.hub-runner', 'ledger-sync', 'OFF');
  const tg = (from, text) => spawnSync('bash', [DS, 'tg', '--from', from, text], { env, encoding: 'utf8' });
  const term = (arg) => spawnSync('bash', [DS, 'sync', arg], { env, encoding: 'utf8' });
  return { dir, off, tg, term, isOff: () => fs.existsSync(off), done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test('parse: ds sync off|on|status → sync 명령 (help 아님) · 오타는 help', () => {
  for (const [t, want] of [['ds sync off', 'sync-off'], ['DS Sync ON.', 'sync-on'], ['ds sync status', 'sync-status'], ['ds sync', 'sync-status'], ['/ds  sync  off', 'sync-off']]) assert.equal(parseCommand(t), want, t);
  for (const t of ['ds sync offf', 'ds sync off now', 'ds syncoff']) assert.equal(parseCommand(t), 'help', t);
  assert.equal(parseCommand('ds on'), 'all-on');
});

test('ds.sh tg (봇의 실제 길): off → 상태 파일 꺼짐 · status 꺼짐 · on → 켜짐', () => {
  const r = rig(true);
  try {
    let o = r.tg('111', 'ds sync off');
    assert.equal(o.status, 0, o.stderr); assert.match(o.stdout, /원장 자동 동기화 꺼짐/); assert.ok(r.isOff());
    o = r.tg('111', 'ds sync status');
    assert.equal(o.status, 0, o.stderr); assert.match(o.stdout, /^꺼짐 \(ds sync off /);
    o = r.tg('111', 'ds sync on');
    assert.equal(o.status, 0, o.stderr); assert.match(o.stdout, /원장 자동 동기화 켜짐/); assert.ok(!r.isOff());
    o = r.tg('111', 'ds sync');
    assert.equal(o.status, 0, o.stderr); assert.match(o.stdout, /^켜짐 · 10분마다/);
  } finally { r.done(); }
});

test('ds.sh tg: 터미널 ds.sh sync 와 같은 글 · 같은 종료 코드 (같은 길)', () => {
  const r = rig(false);
  try {
    for (const a of ['off', 'status', 'on', 'status']) {
      const viaTg = r.tg('111', `ds sync ${a}`), viaTerm = r.term(a);
      assert.equal(viaTg.status, viaTerm.status, a);
      assert.equal(viaTg.stdout.replace(/\d{4}-\d\d-\d\dT[\d:]+Z/, 'T'), viaTerm.stdout.replace(/\d{4}-\d\d-\d\dT[\d:]+Z/, 'T'), a);
    }
  } finally { r.done(); }
});

test('ds.sh tg: 허락 안 된 --from · --from 없음 = 거절(5) · 상태 그대로', () => {
  const r = rig(true);
  try {
    let o = r.tg('222', 'ds sync off');
    assert.equal(o.status, 5); assert.equal(o.stdout, ''); assert.ok(!r.isOff());
    assert.equal(r.tg('111', 'ds sync off').status, 0); assert.ok(r.isOff());
    o = r.tg('222', 'ds sync on');
    assert.equal(o.status, 5); assert.ok(r.isOff());
    o = spawnSync('bash', [DS, 'tg', 'ds sync on'], { env: { ...process.env, HOME: path.join(r.dir, 'home'), SIM_DS_ACCESS: path.join(r.dir, 'access.json') }, encoding: 'utf8' });
    assert.equal(o.status, 5); assert.ok(r.isOff());
  } finally { r.done(); }
});

test('ds.sh tg: 사용법 답에 ds sync 가 보인다 · sync 오타는 아무것도 안 바꿈', () => {
  const r = rig(true);
  try {
    const o = r.tg('111', 'ds sync offf');
    assert.equal(o.status, 0); assert.match(o.stdout, /ds sync off \(끄기\)/); assert.ok(!r.isOff());
  } finally { r.done(); }
});
