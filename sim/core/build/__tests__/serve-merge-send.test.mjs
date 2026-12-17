// M3-1214-M — 합본 보내기를 진짜 서버에 직접 요청한다: 지금 코드는 서버가 스스로 읽는다(주소에 적힌 값은 안 믿는다) · 붙인 파일이 묶음에 실린다.
// 실행: node --test sim/core/build/__tests__/serve-merge-send.test.mjs
import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { makeTestChannel } from '../../replay/test-channel.mjs';

const PORT = await new Promise((done) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
const URL_ = `http://127.0.0.1:${PORT}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-merge-')), channel = makeTestChannel(dir);
const [A, B] = ['BB-20261213-1200-aaaa', 'BB-20261213-1201-bbbb'], ID = 'MG-20261213-1500-test';
const OLD = 'abcdef1', NEW = 'fffffff', PIC = Buffer.from('사진');
const at = (hhmm) => `2026-12-13T${hhmm}:00.000Z`;
const put = (rel, data) => { const f = path.join(channel, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
const commit = () => { for (const a of [['add', '-A'], ['commit', '-qm', 'oke', '--allow-empty'], ['push', '-q', 'origin', '+HEAD:main']]) execFileSync('git', ['-C', channel, '-c', 'user.name=T', '-c', 'user.email=t@t', ...a]); };
const sidecar = path.join(dir, 'home', '.hub-runner', 'sim-build', `p${PORT}-fork.json`);
const runs = (lanes) => {
  fs.mkdirSync(path.dirname(sidecar), { recursive: true });
  if (lanes) fs.writeFileSync(sidecar, JSON.stringify({ lanes: Object.fromEntries(Object.entries(lanes).map(([k, sha7]) => [k, { sha7 }])) }));
  else fs.rmSync(sidecar, { force: true });
};
const sentFile = path.join(channel, 'merges', ID, 'sent.json');
let proc, token;
const send = async (query = '') => {
  const r = await fetch(`${URL_}/sim/merges/${ID}/send${query}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Sim-Token': token }, body: '{}' });
  return { status: r.status, ...(await r.json()) };
};
const board = async (query = '') => (await fetch(`${URL_}/sim/merges${query}`)).json();

before(async () => {
  const app = path.join(dir, 'app'), out = path.join(dir, 'out');
  fs.mkdirSync(app); fs.mkdirSync(path.join(out, 'shell'), { recursive: true }); fs.mkdirSync(path.join(dir, 'inbox'));
  fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify({ id: 'test-app', channel: { legacy_flat: true }, apps: [{ id: 'left' }, { id: 'right' }], forwards: { host_default: '127.0.0.1', port_default: 9999 } }));
  fs.writeFileSync(path.join(out, 'shell', 'index.html'), '<html>shell</html>');
  const env = { ...process.env, HOME: path.join(dir, 'home'), SIM_APP_DIR: app, SIM_OUT: out, SIM_PORT: String(PORT), SIM_INBOX: path.join(dir, 'inbox'), SIM_CHANNEL: 'on', SIM_CHANNEL_DIR: channel, SIM_CHANNEL_REPO: path.join(dir, 'origin.git'), GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' };
  delete env.SIM_CHANNEL_TEST;
  proc = spawn(process.execPath, [path.join(import.meta.dirname, '..', 'serve.mjs')], { env, stdio: 'ignore' });
  for (let i = 0; !token; i++) {
    token = await fetch(URL_ + '/sim-config.json').then(async (r) => (await r.json()).session_token, () => null);
    if (!token && i > 150) throw new Error('서버가 안 뜸');
    if (!token) await new Promise((r) => setTimeout(r, 100));
  }
});
after(() => { proc?.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); });

beforeEach(() => {
  for (const d of ['bubbles', 'proposals', 'picks', 'merges']) fs.rmSync(path.join(channel, d), { recursive: true, force: true });
  put(`bubbles/${A}.json`, { id: A, at: at('05:00'), kind: 'change', text: '이 사진처럼', attachments: [{ name: '이렇게.png', type: 'image/png', file: '1-이렇게.png' }] });
  put(`bubbles/${B}.json`, { id: B, at: at('05:01'), kind: 'change', text: '메모를 위로', attachments: [{ name: 'b.png', type: 'image/png', file: '1-b.png' }] });
  put(`bubbles/files/${A}/1-이렇게.png`, PIC); put(`bubbles/files/${B}/1-b.png`, 'B');
  [[A, 'pay-btn'], [B, 'memo']].forEach(([id, testid], i) => {
    put(`proposals/${id}/1/index.html`, '<!doctype html><p>시안');
    put(`proposals/${id}/1/meta.json`, { bubble: id, n: 1, at: at('06:00'), title: '제목', base: { code: { left: OLD }, at: at('05:30') }, changes: [{ app: 'left', screen: 's' + i, testid }], on_top_of: null });
    put(`picks/${id}.json`, { bubble: id, n: 1, at: at('07:00'), by: 'kyu' });
  });
  put(`merges/${ID}/index.html`, '<!doctype html><p>합본');
  put(`merges/${ID}/meta.json`, { id: ID, at: at('08:00'), base: { code: { left: OLD }, at: at('05:30') }, from: [{ bubble: A, n: 1 }, { bubble: B, n: 1 }] });
  commit();
  runs({ left: OLD, right: '1234567' });
});

describe('지금 코드는 서버가 읽는다', () => {
  for (const [name, query] of [['주소에 코드가 없음', ''], ['주소에 옛 코드', `?left=${OLD}`], ['다른 앱 것만', '?right=1234567'], ['새 코드', `?left=${NEW}`]]) it(`낡은 합본 · ${name} → 거절하고 무엇이 바뀌었는지 말한다`, async () => {
    runs({ left: NEW, right: '1234567' });
    const r = await send(query);
    assert.deepEqual([r.status, r.ok, fs.existsSync(sentFile)], [409, false, false]);
    assert.ok(r.error.includes(`left ${OLD} → ${NEW}`), r.error);
    assert.ok((await board(query)).blocked.some((b) => b.why === 'code' && r.error.includes(b.text))); // 화면도 같은 말
  });
  it('지금 코드를 서버도 모르면 → 거절', async () => {
    for (const lanes of [null, { right: '1234567' }, { left: null }]) {
      runs(lanes);
      const r = await send(`?left=${OLD}`);
      assert.deepEqual([r.status, fs.existsSync(sentFile)], [409, false]);
      assert.match(r.error, /지금 화면 코드를 몰라서/);
    }
  });
  it('안 낡았으면 주소에 엉뚱한 코드가 적혀 있어도 보낸다', async () => {
    assert.equal((await send(`?left=${NEW}`)).status, 200);
  });
  it('원격에서 방금 바뀐 시안은 보내기 전에 받아서 본다', async () => {
    const c = path.join(dir, 'oke'), meta = path.join(c, `proposals/${A}/1/meta.json`);
    execFileSync('git', ['clone', '-q', path.join(dir, 'origin.git'), c]);
    fs.writeFileSync(meta, JSON.stringify({ ...JSON.parse(fs.readFileSync(meta, 'utf8')), at: at('09:00') }));
    execFileSync('git', ['-C', c, '-c', 'user.name=T', '-c', 'user.email=t@t', 'commit', '-qam', 'oke']);
    execFileSync('git', ['-C', c, 'push', '-q', 'origin', 'HEAD:main']);
    const r = await send();
    assert.deepEqual([r.status, fs.existsSync(sentFile)], [409, false]);
    assert.match(r.error, /낡았어요/);
  });
});

describe('붙인 사진 · 파일', () => {
  it('묶음에 자리와 지문이 실린다 · 사진만 있는 말풍선도 보낸다', async () => {
    put(`bubbles/${B}.json`, { ...JSON.parse(fs.readFileSync(path.join(channel, `bubbles/${B}.json`), 'utf8')), text: '' });
    commit();
    const r = await send(`?left=${OLD}`);
    assert.equal(r.status, 200, r.error);
    const [a, b] = JSON.parse(execFileSync('git', ['-C', path.join(dir, 'origin.git'), 'show', `main:merges/${ID}/sent.json`]).toString()).bubbles;
    assert.deepEqual(a.attachments, [{ name: '이렇게.png', type: 'image/png', file: `bubbles/files/${A}/1-이렇게.png`, sha256: crypto.createHash('sha256').update(PIC).digest('hex') }]);
    assert.deepEqual([b.text, b.attachments.map((x) => x.file)], ['', [`bubbles/files/${B}/1-b.png`]]);
    assert.deepEqual(execFileSync('git', ['-C', path.join(dir, 'origin.git'), 'show', `main:${a.attachments[0].file}`]), PIC); // 적힌 자리에 정말 있다
  });
  it('붙인 파일이 사라졌으면 거절하고 어느 말풍선인지 말한다', async () => {
    fs.rmSync(path.join(channel, `bubbles/files/${B}`), { recursive: true });
    commit();
    const r = await send(`?left=${OLD}`);
    assert.deepEqual([r.status, fs.existsSync(sentFile)], [409, false]);
    assert.match(r.error, /말풍선 2 — 붙인 파일이 사라졌어요 \(b\.png\)/);
  });
});
