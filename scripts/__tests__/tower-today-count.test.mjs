// M1-1221-A — "오늘 끝난 일" 을 번호 속 날짜가 아니라 실제 시각으로 센다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'tower-today-'));
process.env.CI_WATCH_RELAY_DIR = root;
process.env.HOME = join(root, 'home');
for (const d of ['home', 'status/ci']) mkdirSync(join(root, d), { recursive: true });

const NOW = new Date('2026-12-21T05:00:00Z'); // WIB 12:00
const minAgo = (n) => new Date(NOW.getTime() - n * 60_000).toISOString();

const git = (args, at) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], {
  stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at },
});
/** 파일들을 at 시각의 커밋으로 main 에 올린다. 작업 폴더 파일의 mtime 은 늘 "방금" = 막 clone 한 상태. */
function land(at, files) {
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), typeof body === 'string' ? body : JSON.stringify(body));
  }
  git(['add', '--', ...Object.keys(files)], at);
  git(['commit', '-q', '-m', 'x'], at);
  git(['update-ref', 'refs/remotes/origin/main', 'HEAD'], at);
}
const claim = (id, state, at) => ({ [`status/claims/${id}.json`]: { id, hub: id.slice(0, 2).toLowerCase(), state, at } });
const prompt = (id) => ({ [`queue/${id.slice(0, 2).toLowerCase()}/${id}.md`]: `${id}\n\n# 시험 카드 ${id}\n` });

git(['init', '-q'], minAgo(60 * 24 * 60));
land(minAgo(60 * 24 * 60), { 'README.md': 'x', ...prompt('M1-1022-RT') });
land('2026-11-30T03:00:00Z', {
  ...prompt('M1-1130-OD'), // 아무도 안 맡은 몇 주 전 카드
  ...prompt('M1-1130-DONE'), ...claim('M1-1130-DONE', 'done', '2026-11-30T03:00:00Z'),
  'r0/R0-1130-A-report.md': 'CHANGES\n\n# 리뷰 — M1-1130-DONE\n', ...claim('R0-1130-A', 'done', '2026-11-30T03:00:00Z'),
  'm1/M1-1130-REP-report.md': '# 옛 리포트\n',
});
land(minAgo(5), {
  ...prompt('M1-1219-AA'), ...claim('M1-1219-AA', 'done', '2026-12-21T03:00:00Z'),
  ...prompt('M1-1221-BB'), ...claim('M1-1221-BB', 'done', '2026-12-20T03:00:00Z'),
  ...claim('M2-1219-CC', 'done', '2026-12-20T17:01:00Z'), // WIB 자정 1분 뒤 = 오늘
  ...claim('M2-1221-DD', 'done', '2026-12-20T16:59:00Z'), // WIB 자정 1분 앞 = 어제
  ...claim('M2-1219-EE', 'started', '2026-12-21T03:00:00Z'),
  ...claim('R0-1219-FF', 'done', '2026-12-21T04:50:00Z'),
  ...prompt('M1-1201-QQ'), // 옛 번호로 방금 큐에 넣은 것
  'r0/R0-1219-FF-report.md': 'CHANGES\n\n# 리뷰 — M1-1202-TT\n',
});

const { buildExtendedView, buildExtendedViewAsync } = await import('../watch/collect-view.mjs');
const git_ = await import('../watch/sources-git.mjs');
const tower = await import('../tower.mjs');
const render = await import('../watch/ci-watch-render.mjs');

const opts = { repoRoot: root, now: NOW, nowMs: NOW.getTime(), allJson: { hubs: {} }, skipFetch: true, skipGh: true };
const ids = (v, col) => v.cards.filter((c) => c.column === col).map((c) => c.id).sort();

test('오늘 완료 = 끝난 시각의 WIB 날짜 (번호 1219 는 셈 · 번호 1221 이라도 어제 끝났으면 안 셈 · 자정 앞뒤 1분)', () => {
  const v = buildExtendedView(opts);
  assert.equal(v.doneToday, 2); // 1219-AA · 1219-CC
  assert.equal(v.reviewsDoneToday, 1);
});

test('동기와 비동기가 같은 값', async () => {
  const [a, b] = [buildExtendedView(opts), await buildExtendedViewAsync(opts)];
  assert.deepEqual([b.doneToday, b.reviewsDoneToday], [a.doneToday, a.reviewsDoneToday]);
  assert.deepEqual(b.cards.map((c) => [c.id, c.column, c.ageMin]), a.cards.map((c) => [c.id, c.column, c.ageMin]));
});

test('자정 직후: 어제 끝난 리포트 카드가 오늘 완료로 새지 않는다', () => {
  const now = new Date('2026-12-20T17:00:30Z');
  assert.equal(buildExtendedView({ ...opts, now, nowMs: now.getTime() }).cards.some((c) => c.id === 'M1-1130-REP'), false);
  assert.equal(tower.countDoneByDay([{ type: 'prompt', isDone: true, doneAt: '2026-12-20T16:59:00Z' }], now.getTime()).today, 0);
});

test('카드: 옛 번호라도 방금 넣었으면 나오고, 몇 주 전 것은 mtime 이 방금이어도 안 나온다', () => {
  const v = buildExtendedView(opts);
  assert.deepEqual(ids(v, 'queue'), ['M1-1201-QQ']);
  assert.deepEqual(ids(v, 'review'), ['M1-1202-TT']);
  assert.equal(v.cards.find((c) => c.id === 'M1-1201-QQ').ageMin, 5); // 받은 시각이 아니라 올라온 시각
  assert.equal(v.cards.find((c) => c.id === 'M1-1202-TT').ageMin, 10); // 리뷰가 끝난 시각
  assert.deepEqual(v.cards.filter((c) => /-1(022|130)-/.test(c.id)), []);
});

test('검색: 같은 규칙으로 고르고 오늘 끝 · 어제 끝을 끝난 시각으로 센다', () => {
  const idx = tower.buildSearchIndex(root, { nowMs: NOW.getTime() });
  assert.deepEqual(idx.map((e) => e.id).sort(), ['M1-1201-QQ', 'M1-1219-AA', 'M1-1221-BB']);
  assert.deepEqual(tower.countDoneByDay(idx, NOW.getTime()), { today: 1, yesterday: 1 });
});

test('claim 기억: 바뀐 claim 은 다음 읽기에 바로 반영된다', async () => {
  const state = (list) => list.find((c) => c.id === 'M2-1219-EE').state;
  assert.equal(state(git_.scanClaimsDirGitFast(root)), 'started');
  land(minAgo(1), claim('M2-1219-EE', 'done', minAgo(1)));
  assert.equal(state(git_.scanClaimsDirGitFast(root)), 'done');
  assert.equal(state(await git_.scanClaimsDirGitFastAsync(root)), 'done');
  assert.equal(buildExtendedView(opts).doneToday, 3);
});

const writeCi = (day, recs) => writeFileSync(join(root, 'status/ci', `${day}.jsonl`), recs.map((r) => JSON.stringify(r)).join('\n') + '\n');

test('클라우드 한도: 만들어진 날(WIB)로 센다 · 자정을 걸친 잡 둘', () => {
  const cloud = (id, created_at, o = {}) => ({ id, repo: 'x/storeport', workflow: 'ci', job: 'heavy-cloud', runner_kind: 'cloud', runner_name: 'GitHub Actions 1', created_at, conclusion: 'success', ...o });
  const late = cloud(1, '2026-12-20T16:55:00Z'); // 어제 23:55 에 만들어져 오늘 끝남
  const next = cloud(2, '2026-12-21T16:55:00Z'); // 오늘 23:55 에 만들어져 내일 끝남
  writeCi('2026-12-21', [late, cloud(3, '2026-12-21T03:00:00Z'), cloud(4, '2026-12-21T03:00:00Z', { conclusion: 'skipped', runner_name: null })]);
  writeCi('2026-12-22', [next, cloud(3, '2026-12-21T03:00:00Z')]); // 3 은 두 번 적힘
  assert.equal(tower.readRealCloudData('2026-12-21', 5).quotaCount, 2);
  assert.equal(tower.readRealCloudData('2026-12-20', 5).quotaCount, 1); // 그 날짜 파일이 없어도
  assert.equal(render.countQuotaOn([late, next], '2026-12-21'), 1);
});

test('실서버 e2e 공백: 35시간 = 조용 · 37시간 = 한 줄 · 기록 없음은 안 돌았다고 하지 않는다', () => {
  const e2e = (hoursAgo, conclusion = 'success') => ({ job: 'e2e · case 1 (실서버)', workflow: 'e2e-cd-pos · x', completed_at: minAgo(hoursAgo * 60), conclusion });
  const stale = (recs) => { writeCi('2026-12-21', [e2e(1, 'skipped')]); writeCi('2026-12-20', []); writeCi('2026-12-19', recs); return tower.computeE2eStaleAlert('2026-12-21', NOW.getTime()); };
  assert.deepEqual(stale([e2e(35)]), []);
  const [a, ...rest] = stale([e2e(37)]);
  assert.equal(rest.length, 0);
  assert.match(a.msg, /37시간 전/);
  const [none] = stale([]);
  assert.match(none.msg, /기록 없음/);
  assert.doesNotMatch(none.msg, /안 돎/);
});

test.after(() => rmSync(root, { recursive: true, force: true }));
