// M1-1217-TA · M1-1217-UA: sim-reply 가 답 · 제안을 올린 뒤 그 말풍선의 채널 intake/<app>/<BB-…>.json(app = --app) 을 "답 옴"(answered)으로 적는다.
// 실행: node --test scripts/__tests__/sim-reply-intake.test.mjs   (채널 = 임시 폴더의 bare repo · 실제 채널 무접촉)
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), CLI = path.resolve(HERE, '../sim-reply.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-reply-intake-')), bare = path.join(tmp, 'channel.git');
const ident = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const ENV = { ...process.env, ...ident, SIM_CHANNEL_REPO: bare };
delete ENV.SIM_CHANNEL_TEST;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', env: ENV }).trim();
const json = (f) => { try { return JSON.parse(git(bare, 'show', `main:${f}`)); } catch { return null; } };
const log = () => git(bare, 'log', '--format=%s', 'main').split('\n');
const cli = (args, env = {}) => { const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...ENV, ...env } }); return [r.status, r.stdout + r.stderr]; };
function put(files) {
  const dir = fs.mkdtempSync(path.join(tmp, 'other-'));
  git(tmp, 'clone', '-q', bare, dir);
  for (const [f, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), JSON.stringify(body)); }
  git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', 'other'); git(dir, 'push', '-q', 'origin', 'HEAD:main');
}
const APP = 'meros-pos-cd'; // --app 기본값 (시험 자료일 뿐 · 코드는 --app 을 그대로 씀)
const B5 = 'BB-20261217-1104-eeee';
const B1 = 'BB-20261217-1100-aaaa', B2 = 'BB-20261217-1101-bbbb', B3 = 'BB-20261217-1102-cccc', B4 = 'BB-20261217-1103-dddd';
const SHA = 'a1b2c3d'.padEnd(40, '0');
const reply = (b, n = '1') => ['reply', '--bubble', b, '--n', n, '--cause', '반올림을 두 번 함', '--no-replay', '도구 문제'];
const htmlFile = path.join(tmp, 'p.html');

before(() => {
  git(tmp, 'init', '-q', '--bare', '-b', 'main', bare);
  fs.writeFileSync(htmlFile, '<!doctype html><html><body><b>시안</b></body></html>');
  put({
    [`bubbles/${B1}.json`]: { id: B1 }, [`bubbles/${B2}.json`]: { id: B2 }, [`bubbles/${B3}.json`]: { id: B3 }, [`bubbles/_test/${B4}.json`]: { id: B4 }, [`bubbles/${B5}.json`]: { id: B5, app: 'sample-toy' },
    // 감시 장치가 먼저 접수해 둔 말풍선 — 옛 평평한 자리(B1 고치기 전 모양 · app 없음)
    [`intake/${B2}.json`]: { id: B2, task: 'M0-1217-A', hub: 'm0', state: 'working', at: { received: '2026-12-17T03:00:00.000Z', working: '2026-12-17T03:10:00.000Z' }, answer: null },
  });
});

test('답을 올리면 intake 가 없던 말풍선도 answered(reply) 로 새로 · task · hub 는 모르면 null', () => {
  const [code, out] = cli(reply(B1));
  assert.equal(code, 0, out);
  const got = json(`intake/${APP}/${B1}.json`);
  assert.equal(json(`intake/${B1}.json`), null, '평평한 자리에는 안 씀');
  assert.deepEqual({ ...got, at: Object.keys(got.at) }, { id: B1, app: APP, task: null, hub: null, state: 'answered', at: ['answered'], answer: { kind: 'reply', ref: `replies/${B1}/1.json` } });
  assert.equal(log()[0], `intake: ${B1} answered -`);
  assert.equal(log()[1], `reply: ${B1} 1`, '답이 먼저 · intake 가 뒤');
  assert.match(out, /답 옴 \(reply\)/);
});

test('제안을 올리면 감시 장치가 옛 자리에 적어 둔 task · hub · 앞 시각을 읽어 남기고 새 자리 intake/<app>/ 에 answered(proposal)', () => {
  const [code, out] = cli(['proposal', '--bubble', B2, '--n', '1', '--title', '버튼을 아래로', '--html', htmlFile, '--code', `pos=${SHA}`, '--base-at', '2026-12-17T10:00:00+07:00', '--change', 'pos,결제,pay']);
  assert.equal(code, 0, out);
  const got = json(`intake/${APP}/${B2}.json`);
  assert.equal(got.state, 'answered');
  assert.equal(got.app, APP);
  assert.deepEqual([got.task, got.hub, got.at.received, got.at.working], ['M0-1217-A', 'm0', '2026-12-17T03:00:00.000Z', '2026-12-17T03:10:00.000Z']);
  assert.deepEqual(got.answer, { kind: 'proposal', ref: `proposals/${B2}/1` });
  assert.equal(log()[0], `intake: ${B2} answered M0-1217-A`);
});

test('실패(거절 · 채널에 못 닿음 · --dry-run)면 intake 를 안 씀', () => {
  const n = log().length;
  assert.equal(cli(reply(B3, '2'))[0], 1, '번호를 건너뜀 → 거절');
  assert.equal(cli([...reply(B3), '--dry-run'])[0], 0);
  assert.equal(cli(reply(B3), { SIM_CHANNEL_REPO: path.join(tmp, 'none.git') })[0], 2);
  assert.equal(log().length, n, '채널 커밋 0');
  assert.equal(json(`intake/${B3}.json`), null);
  assert.equal(json(`intake/${APP}/${B3}.json`), null);
});

test('시험 모드(SIM_CHANNEL_TEST=1)면 intake/_test/ 에 — 채널의 다른 폴더와 같은 규칙', () => {
  const [code, out] = cli(reply(B4), { SIM_CHANNEL_TEST: '1' });
  assert.equal(code, 0, out);
  assert.equal(json(`intake/${B4}.json`), null);
  assert.deepEqual(json(`intake/_test/${APP}/${B4}.json`).answer, { kind: 'reply', ref: `replies/_test/${B4}/1.json` });
});

test('두 번째 답이면 answer 를 새 답으로 바꾼다 (answered 시각은 첫 답 그대로)', () => {
  const first = json(`intake/${APP}/${B1}.json`);
  assert.equal(cli(reply(B1, '2'))[0], 0);
  const got = json(`intake/${APP}/${B1}.json`);
  assert.deepEqual(got.answer, { kind: 'reply', ref: `replies/${B1}/2.json` });
  assert.equal(got.at.answered, first.at.answered);
});

test('--app 이 다르면 그 앱 폴더에 — 앱마다 자리가 나뉜다 (R0-1217-AL B1)', () => {
  const [code, out] = cli([...reply(B5), '--app', 'sample-toy']);
  assert.equal(code, 0, out);
  assert.equal(json(`intake/${APP}/${B5}.json`), null);
  const got = json(`intake/sample-toy/${B5}.json`);
  assert.deepEqual([got.app, got.state], ['sample-toy', 'answered']);
});
