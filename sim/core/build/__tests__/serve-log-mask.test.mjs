// M1-1214-C: 설계심 서버 로그에 폴더 경로 · 사용자 이름 · 번호 · 주소의 값 · 요청 본문이 남지 않는다.
// 실행: node --test sim/core/build/__tests__/serve-log-mask.test.mjs
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { maskPaths } from '../../observer/log-safe.mjs';
import { waitLog } from './wait-log.mjs';

const SERVE_MJS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'serve.mjs');
const REPO_ROOT = path.resolve(path.dirname(SERVE_MJS), '../../..');
const TOKEN = 'log-mask-token';
const PHONE = '6135550123'; // 지어낸 번호
const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

describe('serve.mjs · 로그 가림 (M1-1214-C)', { skip: process.getuid?.() === 0 }, () => {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'serve-logmask-')));
  const bare = path.join(tmp, 'bare.git'), clone = path.join(tmp, 'clone'), gitDir = path.join(clone, '.git');
  const env = {
    PATH: process.env.PATH, HOME: tmp, SIM_HOST: '127.0.0.1', SIM_SESSION_TOKEN: TOKEN, SIM_CHANNEL_REPO: bare, SIM_CHANNEL_DIR: clone,
    SIM_APP_DIR: path.join(tmp, 'app'), SIM_OUT: path.join(tmp, 'out'), SIM_INBOX: path.join(tmp, 'inbox'), SIM_STORE_DIR: path.join(tmp, 'store'),
    GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t', GIT_CONFIG_GLOBAL: '/dev/null',
  };
  const git = (cwd, ...a) => execFileSync('git', a, { cwd, env, stdio: 'pipe' });
  const procs = [], logs = [];

  // 한 대 띄우기. up=false 면 스스로 꺼질 때까지 기다린다.
  async function start(more = {}, up = true, serve = SERVE_MJS) {
    const port = more.SIM_PORT ?? String(await freePort());
    const proc = spawn(process.execPath, [serve], { env: { ...env, SIM_PORT: port, ...more }, stdio: ['ignore', 'pipe', 'pipe'] });
    const s = { port, log: '', send, logged: (re) => waitLog(() => s.log, re) };
    s.closed = new Promise((r) => proc.on('close', r)); // 꺼지고 로그도 끝까지 다 온 때
    s.stop = () => { proc.kill('SIGTERM'); return s.closed; };
    procs.push(proc); logs.push(s);
    for (const out of [proc.stdout, proc.stderr]) out.on('data', (d) => { s.log += d; });
    if (!up) { s.code = await s.closed; return s; }
    for (let i = 0; ; i++) {
      try { await send('GET', '/'); return s; } catch (e) { if (i > 80) throw e; await new Promise((r) => setTimeout(r, 100)); }
    }
    function send(method, urlPath, body, timeout = 8000) {
      return new Promise((resolve, reject) => {
        const req = http.request({ host: '127.0.0.1', port, path: urlPath, method, headers: { 'x-sim-token': TOKEN, 'content-type': 'application/json' }, timeout }, (res) => {
          let text = '';
          res.on('data', (d) => { text += d; });
          res.on('end', () => resolve({ status: res.statusCode, text }));
        });
        req.on('timeout', () => req.destroy(new Error('응답 없음')));
        req.on('error', reject);
        req.end(body && JSON.stringify(body));
      });
    }
  }
  const bubble = { bubbles: [{ id: 'b1', kind: 'change', text: '본문표시', targets: [] }] };
  let main, backend;

  before(async () => {
    fs.mkdirSync(path.join(tmp, 'app'));
    fs.mkdirSync(path.join(tmp, 'out', 'shell'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'app', 'sim.config.json'), JSON.stringify({
      id: 'test-app', apps: [{ id: 'main' }],
      forwards: { host_default: '127.0.0.1', port_default: await freePort(), admin_token_file_template: '${HOME}/token-${port}' },
    }));
    fs.writeFileSync(path.join(tmp, 'out', 'shell', 'index.html'), '<html><head></head><body>shell</body></html>');
    git(tmp, 'init', '-q', '--bare', '-b', 'main', bare);
    git(tmp, 'clone', '-q', bare, clone);
    git(clone, 'commit', '-q', '--allow-empty', '-m', 'init');
    git(clone, 'push', '-q', 'origin', 'HEAD:main');
    main = await start();
    const ok = await main.send('POST', '/sim/inbox', bubble); // 켤 때 도는 채널 작업이 끝난 뒤에 저장된다 → 뒤 시험이 그 작업과 안 겹친다
    assert.equal(JSON.parse(ok.text).pushed, true, '평소 저장이 안 됨');
  });
  after(() => {
    for (const p of procs) p.kill('SIGTERM');
    backend?.closeAllConnections(); backend?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('채널 .git 이 잠겼을 때 지우기 → 입구 · 오류 이름 · 자리만', async () => {
    fs.chmodSync(gitDir, 0o500);
    try { assert.equal((await main.send('POST', `/sim/paths/path/${PHONE}/delete?phone=${PHONE}&${PHONE}=1`, { note: '본문표시' })).status, 500); } finally { fs.chmodSync(gitDir, 0o755); }
    await main.logged(/\[serve\] POST \/sim\/paths\/path\/#\/delete\?phone=#&#=# 실패 — Error EACCES mkdir 파일 sim-channel\.lock @ sim\/core\/store\/channel\.mjs:\d+:\d+/);
  });

  it('커밋 실패 → git 글 대신 종료 코드 · 까닭 · 자리', async () => {
    const hook = path.join(gitDir, 'hooks', 'pre-commit');
    fs.mkdirSync(path.dirname(hook), { recursive: true });
    fs.writeFileSync(hook, `#!/bin/sh\necho "fatal: ${clone}/x ${PHONE}: Permission denied" >&2\nexit 1\n`, { mode: 0o755 });
    try { await main.send('POST', '/sim/inbox', bubble); } finally { fs.rmSync(hook); }
    await main.logged(/\[channel\] commit 실패: git 종료 1 · 권한 없음 @ sim\/core\/store\/channel\.mjs:\d+:\d+/);
  });

  it('받아 올 저장소가 없을 때', async () => {
    const s = await start({ SIM_CHANNEL_REPO: path.join(tmp, `none-${PHONE}`), SIM_CHANNEL_DIR: path.join(tmp, 'clone2') });
    await s.send('POST', '/sim/inbox', bubble);
    await s.logged(/\[channel\] clone 실패: git 종료 128 · 저장소 없음 @ sim\/core\/store\/channel\.mjs:\d+:\d+/);
  });

  it('받아 올 자리에 다른 파일이 이미 있을 때', async () => {
    const dir = path.join(tmp, 'clone3');
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'x'), '');
    const s = await start({ SIM_CHANNEL_DIR: dir });
    await s.send('POST', '/sim/inbox', bubble);
    await s.logged(/\[channel\] clone 실패: git 종료 128 · 폴더가 이미 있고 비어 있지 않음 @ /);
  });

  // 외부 결제 대역이 켜지면 프록시가 백엔드의 JSON 을 열어 본다 → 그 길에서 백엔드가 삐끗해도 서버는 떠 있어야 한다 (M2-1214-B).
  it('백엔드가 빈 답 · 깨진 답 · 500 · 끊김 · 답 없음 → 서버는 그대로, 다음 요청은 200', async () => {
    const json = { 'content-type': 'application/json' };
    const answers = {
      empty: (res) => res.writeHead(200, json).end(),
      broken: (res) => res.writeHead(200, json).end(`{본문표시 ${PHONE} ${tmp}`),
      'error-json': (res) => res.writeHead(500, json).end('{"message":"x"}'),
      'error-broken': (res) => res.writeHead(500, json).end(`<본문표시 ${PHONE}`),
      drop: (res) => res.destroy(),
      'cut-short': (res) => { res.writeHead(200, { ...json, 'content-length': '99' }); res.write('{"a":'); setTimeout(() => res.destroy(), 50); },
      silent: () => {},
      me: (res) => res.writeHead(200, json).end('{"email":"a@test.local"}'),
      ok: (res) => res.writeHead(200, json).end('{"ok":true}'),
    };
    backend = http.createServer((req, res) => answers[req.url.split('?')[0].split('/')[2]](res));
    await new Promise((r) => backend.listen(0, '127.0.0.1', r));
    const app = path.join(tmp, 'app-standin');
    fs.mkdirSync(app);
    fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify({
      id: 'test-app', apps: [{ id: 'main' }], intercept: ['/api'], forwards: { host_default: '127.0.0.1', port_default: backend.address().port },
      standin: {
        label: 't', test_db: { path: '/api/me', field: 'email', suffix: '@test.local' }, routes: [],
        trigger: { method: 'POST', path: '/api/:id/pay', body: {}, error: 'none' },
        rewrite: { marker: 'M', set: {}, drop: [], order_fields: {}, order_id_fields: [] },
      },
    }));
    const s = await start({ SIM_APP_DIR: app });
    await s.logged(/외부 결제 대역: 켜짐/); // 꺼져 있으면 아래가 문제의 길을 안 지난다
    const ask = async (method, name) => {
      const r = await s.send(method, `/api/${name}/${PHONE}?phone=${PHONE}`, undefined, 1000).catch((e) => ({ status: e.message }));
      const next = await s.send('GET', '/api/ok').catch((e) => ({ status: e.message }));
      return [method, name, r.status, next.status];
    };
    const got = [];
    for (const name of Object.keys(answers).slice(0, 7)) got.push(await ask('GET', name));
    got.push(await ask('HEAD', 'ok'));
    assert.deepEqual(got, [
      ['GET', 'empty', 200, 200], ['GET', 'broken', 200, 200], ['GET', 'error-json', 500, 200], ['GET', 'error-broken', 500, 200],
      ['GET', 'drop', 502, 200], ['GET', 'cut-short', '응답 없음', 200], ['GET', 'silent', '응답 없음', 200], ['HEAD', 'ok', 200, 200],
    ]);
    await s.stop(); // 로그가 다 온 뒤에 센다
    assert.equal(s.log.match(/\[http-proxy\] transform 실패 — 원래 응답 그대로: SyntaxError @ sim\/core\/observer\/http-proxy\.mjs:\d+:\d+/g)?.length, 4);
    assert.doesNotMatch(s.log, /꺼짐 — /);
  });

  // R0-1219-BJ B1: 요청 기록 파일에 폼으로 보낸 비밀번호가 남지 않는다. 백엔드에는 그대로 간다.
  it('요청 기록: 폼 · 서버 액션 · 글 본문은 종류와 길이만, JSON 은 칸 이름으로 가린다', async () => {
    const WORD = 'kucing-Biru-77', got = []; // 지어낸 비밀번호
    const door = http.createServer((req, res) => {
      let text = '';
      req.on('data', (d) => { text += d; }).on('end', () => { got.push(text); res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}'); });
    });
    await new Promise((r) => door.listen(0, '127.0.0.1', r));
    try {
      const app = path.join(tmp, 'app-forms'), inbox = path.join(tmp, 'inbox-forms');
      fs.mkdirSync(app);
      fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify({ id: 'test-app', apps: [{ id: 'main' }], intercept: ['/api'], forwards: { host_default: '127.0.0.1', port_default: door.address().port } }));
      const s = await start({ SIM_APP_DIR: app, SIM_INBOX: inbox });
      const form = new FormData();
      form.set('email', 'a@test.local'); form.set('password', WORD);
      const json = { 'content-type': 'application/json' }, fields = { email: 'a@test.local', password: WORD };
      const sent = [
        { body: JSON.stringify(fields), headers: json },
        { body: form },
        { body: new URLSearchParams(fields) },
        { body: form, headers: { 'next-action': 'abc' } },
        { body: JSON.stringify(['a@test.local', WORD]), headers: { 'next-action': 'abc', 'content-type': 'text/plain;charset=UTF-8' } },
        { body: JSON.stringify(fields), headers: { 'content-type': 'text/plain' } },
        { body: JSON.stringify(fields).slice(0, -1), headers: json }, // 깨진 JSON
      ];
      for (const { body, headers } of sent) assert.equal((await fetch(`http://127.0.0.1:${s.port}/api/login`, { method: 'POST', body, headers: { 'x-sim-token': TOKEN, ...headers } })).status, 200);
      const file = path.join(inbox, 'observer', 'http-proxy.jsonl');
      const read = () => fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.path === '/api/login');
      for (let i = 0; i < 50 && read().length < sent.length; i++) await new Promise((r) => setTimeout(r, 20)); // 기록은 응답 뒤에 쓴다
      const rows = read().map((r) => r.reqBody);
      assert.deepEqual(rows[0], { email: '•••', password: '•••' });
      assert.deepEqual(rows.slice(1).map((r) => [r.type, Object.keys(r).join(), r.bytes > 10]),
        ['multipart/form-data', 'application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain', 'text/plain', 'application/json'].map((t) => [t, 'type,bytes', true]));
      assert.equal(fs.readFileSync(file, 'utf8').split(WORD).length - 1, 0, '기록 파일에 비밀번호가 있음');
      assert.equal(got.filter((t) => t.includes(WORD)).length, sent.length, '백엔드가 받은 본문이 달라짐');
    } finally { door.closeAllConnections(); door.close(); }
  });

  it('못 켜질 때(포트 겹침 · 깨진 설정 · 없는 폴더) → 종료 코드 1, 까닭은 남는다', async () => {
    const busy = await start({ SIM_PORT: main.port }, false);
    assert.equal(busy.code, 1);
    assert.match(busy.log, /EADDRINUSE/);
    const bad = path.join(tmp, 'bad');
    fs.mkdirSync(bad);
    fs.writeFileSync(path.join(bad, 'sim.config.json'), `{본문표시 ${PHONE}`);
    const broken = await start({ SIM_APP_DIR: bad }, false);
    assert.equal(broken.code, 1);
    assert.match(broken.log, /SyntaxError @ sim\/core\/build\/serve\.mjs:\d+:\d+/);
    const none = await start({ SIM_OUT: path.join(tmp, 'no-out') }, false);
    assert.equal(none.code, 1);
    assert.match(none.log, /출력 디렉토리 없음: ~\/no-out/);
  });

  // R0-1214-F: 되돌린 ✓ 의 대본을 이 컴퓨터에서 못 지울 때. 진짜 sim/verify/approved 를 잠그지 않게 서버 코드를 임시 폴더에 복사해 띄운다.
  it('대본 폴더가 잠겼을 때 ✓ 되돌리기 → 200, 로그에는 오류 이름 · 파일 · 자리만', async () => {
    const repo = path.join(tmp, 'repo'), approved = path.join(repo, 'sim/verify/approved'), dir = path.join(tmp, 'clone-undo');
    for (const d of ['sim/core', 'scripts']) fs.cpSync(path.join(REPO_ROOT, d), path.join(repo, d), { recursive: true, filter: (p) => !/node_modules|__tests__/.test(p) });
    fs.mkdirSync(approved, { recursive: true });
    fs.writeFileSync(path.join(approved, 'p-undo.spec.mjs'), '');
    git(tmp, 'clone', '-q', bare, dir);
    const put = (rel, data) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), JSON.stringify(data)); };
    put('paths/p-undo/path.json', { id: 'p-undo', status: 'approved', promoted: [{ case_id: 'c', replies: [{ bubble: 'BB-1', n: 1 }], version: 1, created: true }] });
    put('paths/p-undo/expected.json', { version: 1, steps: [] });
    put('replies/BB-1/1.json', { color: 'green', outcome: 'fixed' });
    put('verdicts/BB-1-1.json', { bubble: 'BB-1', n: 1, ok: true });
    git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', 'undo'); git(dir, 'push', '-q', 'origin', 'HEAD:main');
    const s = await start({ SIM_CHANNEL_DIR: dir }, true, path.join(repo, 'sim/core/build/serve.mjs'));
    await s.send('POST', '/sim/inbox', bubble); // 켤 때 도는 채널 작업이 끝난 뒤에 잠근다
    fs.writeFileSync(path.join(approved, 'p-undo.spec.mjs'), '');
    fs.chmodSync(approved, 0o500);
    let r;
    try { r = await s.send('POST', '/sim/verdicts/BB-1/1/undo'); } finally { fs.chmodSync(approved, 0o755); }
    assert.deepEqual([r.status, JSON.parse(r.text).path_id], [200, 'p-undo'], r.text);
    await s.logged(/\[serve\] 이 컴퓨터의 대본을 못 맞춤 — Error EACCES \w+ 파일 p-undo\.spec\.mjs @ sim\/core\/build\/routes\/verdict\.mjs:\d+:\d+/);
    for (const d of [tmp, os.homedir(), os.userInfo().username]) assert.equal(s.log.split(d).length - 1, 0, '로그에 홈 경로 · 사용자 이름이 있음');
  });

  it('응답에 싣는 오류 글 → 까닭은 남고 폴더 경로는 없다', async () => {
    fs.chmodSync(gitDir, 0o500);
    let locked;
    try { locked = await main.send('POST', '/sim/paths/path/x/delete', {}); } finally { fs.chmodSync(gitDir, 0o755); }
    assert.equal(locked.status, 500);
    assert.match(JSON.parse(locked.text).error, /EACCES.*'…\/sim-channel\.lock'/);
    const dir = path.join(tmp, 'clone-gone'); // 받아 온 뒤 원격이 없어짐 → git 글이 pushError 로 간다
    git(tmp, 'clone', '-q', bare, dir);
    git(dir, 'remote', 'set-url', 'origin', path.join(tmp, 'gone.git'));
    const s = await start({ SIM_CHANNEL_DIR: dir });
    const unsent = await s.send('POST', '/sim/inbox', bubble);
    assert.match(JSON.parse(unsent.text).pushError, /'…\/gone\.git' does not appear to be a git repository/);
    for (const said of [JSON.parse(locked.text).error, JSON.parse(unsent.text).pushError]) assert.ok(![tmp, os.homedir(), REPO_ROOT].some((d) => said.includes(d)), '오류 글에 폴더 경로가 있음');
  });

  it('maskPaths — 경로만 줄이고 주소 · 안내 글은 그대로', () => {
    const home = os.homedir();
    for (const [from, to] of [
      [`EACCES: '${home}/a b/c.mjs'`, "EACCES: '…/c.mjs'"],
      [`fatal: ${home}/x/clone/.git: no`, 'fatal: …/.git: no'],
      ['To file:///home/who/x/bare.git', 'To …/bare.git'],
      ["unable to access 'https://github.com/o/r.git/': 403", "unable to access 'https://github.com/o/r.git/': 403"],
      ['새 응답 2 이 와 있어요 (refs/heads/main · 1/2)', '새 응답 2 이 와 있어요 (refs/heads/main · 1/2)'],
    ]) assert.equal(maskPaths(from), to);
  });

  // 위 시험들이 낸 로그 전부 (켤 때 찍는 줄까지)
  it('어느 로그에도 폴더 경로 · 8자리 넘는 숫자 · 본문이 없다', async () => {
    await Promise.all(logs.map((s) => s.stop())); // 늦게 오는 줄까지 다 받고 본다
    if (process.env.SHOW_LOG) for (const s of logs) console.log(s.log);
    assert.match(main.log, /inbox: ~\/inbox/); // 켤 때 찍는 자리는 ~ 로 계속 보인다
    for (const { log } of logs) {
      assert.ok(log.length > 0);
      for (const dir of [tmp, os.tmpdir(), os.homedir(), REPO_ROOT]) {
        for (const d of [dir, dir.replace(/\d/g, '#')]) assert.ok(!log.includes(d), '로그에 폴더 경로가 있음');
      }
      assert.doesNotMatch(log, /\d{8,}|file:\/\/|\/Users\/|\/home\/|본문표시/);
    }
  });

  // 위에서 안 걸어 본 자리와 앞으로 생길 자리: 서버 코드의 로그 줄에 오류 글 · git 글 · 주소를 그대로 넣지 않는다.
  it('로그 줄은 가리는 함수를 거친다', () => {
    const core = path.join(REPO_ROOT, 'sim/core');
    const files = ['build/serve.mjs', ...['build/routes', 'store', 'observer'].flatMap((d) => fs.readdirSync(path.join(core, d)).filter((f) => f.endsWith('.mjs')).map((f) => `${d}/${f}`))];
    const bad = files.flatMap((f) => fs.readFileSync(path.join(core, f), 'utf8').split('\n').flatMap((l, i) => {
      const log = /console\.(?:log|info|warn|error)\((.*)/.exec(l)?.[1].replace(/(?:errorBrief|gitBrief|entryOf|shortPath)\((?:[^()]|\([^()]*\))*\)/g, '');
      return log && /\.message|\.stack|stderr|stdout|urlPath|\.url\b|_DIR\}|_FILE\}|_LOG\}|Path\}|, (?:e|err)\)/.test(log) ? [`${f}:${i + 1}`] : [];
    }));
    assert.deepEqual(bad, []);
  });

  // 글자만 보는 위 시험은 불러오기가 빠진 것을 못 잡는다: 쓰는 곳은 늘 불러온 곳이어야 하고, 불러온 이름은 실제로 있어야 한다.
  it('가리는 함수를 쓰는 파일은 그 함수를 불러온다', async () => {
    const names = Object.keys(await import('../../observer/log-safe.mjs'));
    const core = path.join(REPO_ROOT, 'sim/core');
    const bad = [];
    let users = 0;
    for (const f of fs.readdirSync(core, { recursive: true }).filter((n) => n.endsWith('.mjs') && !/__tests__|node_modules|log-safe/.test(n))) {
      const src = fs.readFileSync(path.join(core, f), 'utf8');
      const got = (/import \{([^}]*)\} from '[^']*\/log-safe\.mjs'/.exec(src)?.[1] ?? '').split(',').map((n) => n.trim()).filter(Boolean);
      const used = names.filter((n) => new RegExp(`(?<![\\w.])${n}\\(`).test(src));
      if (used.length) users++;
      bad.push(...used.filter((n) => !got.includes(n)).map((n) => `${f}: ${n} 을 안 불러옴`), ...got.filter((n) => !names.includes(n)).map((n) => `${f}: ${n} 은 없는 이름`));
    }
    assert.ok(users >= 4);
    assert.deepEqual(bad, []);
  });
});
