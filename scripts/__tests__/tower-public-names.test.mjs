// R0-1219-CD · 공개 브랜치(ci-watch-state)에 올라갈 자료에 러너의 사람 이름이 없는지 — 진짜 collectData() 와 진짜 웹 서버로 본다.
// gh 는 가짜, HOME · 저장소는 임시 폴더. CI_WATCH_WEB_DIR 를 비워 두므로 서버는 아무 데도 push 하지 않는다.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = fileURLToPath(new URL('..', import.meta.url));
const OWNER = 'Someones';
const BOOK = `${OWNER}-MacBook-Pro-M1`;
const SP = 'CuriocityDevAi/storeport';
let dir; let env;

before(() => {
  dir = mkdtempSync(join(tmpdir(), 'tower-names-'));
  const put = (path, text, mode) => { mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path), text, { mode }); };
  const runners = [BOOK, 'ci-box-storeport-heavy-imac'].map((name) => ({ name, status: 'online', busy: true, labels: [{ name: 'curiocity-mac' }] }));
  put('bin/gh', `#!/bin/sh\ncase "$*" in *storeport/actions/runners*) echo '${JSON.stringify({ runners })}';; *) echo '{}';; esac\n`, 0o755);
  const now = new Date().toISOString();
  const job = { runner: BOOK, repo: SP, pr: '#677', job: 'heavy-mac-pos', running_min: 3 };
  put('home/.hub-runner/status-wt/all.json', JSON.stringify({
    at: now, runner: 'v8', hubs: {}, ci_runners: [{ name: BOOK, status: 'online', busy: true }], err_tail: `actions.runner.x.${BOOK} 실패`,
    ci: { data: { at: now, heavy: { in_progress: [job], queued: [] }, light: { in_progress: [], queued: [] } } },
  }));
  mkdirSync(join(dir, 'repo'));
  execFileSync('git', ['init', '-q', join(dir, 'repo')]);
  env = { ...process.env, HOME: join(dir, 'home'), PATH: `${join(dir, 'bin')}:${process.env.PATH}`, CI_WATCH_RELAY_DIR: join(dir, 'repo') };
  delete env.CI_WATCH_WEB_DIR; // 있으면 서버가 push 한다
});
after(() => rmSync(dir, { recursive: true, force: true }));

/** 이름이 빠진 것이지 자료가 통째로 빠진 것이 아님을 같이 본다. */
function check(text) {
  const d = JSON.parse(text);
  assert.equal(text.split(OWNER).length - 1, 0, '사람 이름 0건');
  const book = d.ghRunners.byRepo[SP].find((r) => r.name === 'MacBook-Pro-M1');
  assert.ok(book?.busy, '맥북 러너는 남아 있다');
  assert.ok(d.allJson.ci_runners.some((r) => r.name === 'ci-box-storeport-heavy-imac'), 'iMac 이름은 그대로');
  assert.equal(d.allJson.ci.data.heavy.in_progress[0].runner, book.name, '잡과 러너가 같은 이름으로 이어진다');
  assert.equal(d.busyJobMap[book.name].pr, '#677');
  assert.match(d.allJson.err_tail, /MacBook-Pro-M1 실패/);
}

describe('공개되는 자료의 러너 이름', () => {
  it('collectData() 결과에 사람 이름 0건', () => {
    const code = `const { collectData } = await import(${JSON.stringify(join(SCRIPTS, 'tower.mjs'))});
      const { writeFileSync } = await import('node:fs');
      const d = await collectData({ skipNotify: true });
      writeFileSync(process.argv[1], JSON.stringify(d, (k, v) => (v instanceof Map ? Object.fromEntries(v) : v)));
      process.exit(0);`;
    const out = join(dir, 'data.json');
    execFileSync(process.execPath, ['--input-type=module', '-e', code, out], { env, stdio: 'ignore', timeout: 60_000 });
    check(readFileSync(out, 'utf8'));
  });

  it('웹 서버가 올릴 state.json 에 사람 이름 0건', async () => {
    const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
    const child = spawn(process.execPath, [join(SCRIPTS, 'ci-watch-web', 'server.mjs')], { env: { ...env, CI_WATCH_PORT: String(port), CI_WATCH_HOST: '127.0.0.1' }, stdio: 'ignore' });
    try {
      let body = null;
      for (let i = 0; i < 100 && !body; i++) {
        body = await fetch(`http://127.0.0.1:${port}/api/state`).then((r) => r.text(), () => null);
        if (!body) await new Promise((r) => setTimeout(r, 200));
      }
      check(body);
      const file = readFileSync(join(dir, 'home', '.ci-watch-web', 'state.json'), 'utf8');
      check(file);
      assert.ok(JSON.parse(file).tuiFrames.desktop, '화면 그림까지 만든 뒤의 파일');
    } finally { child.kill('SIGKILL'); }
  });
});
