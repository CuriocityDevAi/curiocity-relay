#!/usr/bin/env node
// scripts/peer-watch.mjs — Air·iMac 서로 감시 (M1-1211-E)
//
// 한 기기는 자기가 죽은 걸 알릴 수 없다 → 반대편 기기가 상대의 "상태 보고" 커밋 시각을 본다.
//   --target air   : origin/runner-status 최신 커밋 시각 (Air 러너가 ~2분마다 force-push) — iMac 이 실행
//   --target imac  : main 의 `chore(ci-box): heartbeat` 최신 커밋 시각 (iMac 이 5분마다 push) — Air 가 실행
//
// 임계값(기본 30분) 넘게 조용하면 GitHub 이슈(라벨 alert)를 연다 → Kyu 폰 텔레그램 알림(아래).
// 상태는 "열린 경보 이슈가 있느냐" 자체 — 로컬 상태 파일 없음(어느 기기에서 돌려도 같은 판단).
//   오래됨 + 열린 이슈 없음  → 이슈 생성 (alert)
//   오래됨 + 열린 이슈 있음  → 아무것도 안 함 (중복 금지)
//   최신   + 열린 이슈 있음  → 코멘트 1줄 + close (recover)
//   최신   + 열린 이슈 없음  → 아무것도 안 함
// 상태가 바뀔 때만 status/alerts/peer-watch.jsonl 에 1줄 (--sync 면 main 에 commit·push).
// 폰 알림(M1-1211-H): alert·recover 때 텔레그램 봇으로 발송. 설정 = 로컬 ~/.peer-watch/telegram.env (600 · 없으면 생략)
//     TELEGRAM_BOT_TOKEN=...
//     TELEGRAM_CHAT_ID=...
// 러너 설치 막힘(M1-1212-G): Air(--target imac)에서 --repo-dir 의 events/runner-selfupdate-blocked-* 를 같이 보고
//   새 막힘이면 텔레그램 1건(같은 시험·같은 버전은 하루 1번). 러너가 아니라 여기서 보내는 이유 = 막힌 러너는 옛 코드라서.
// Air 메모리 경보(M1-1212-H · M0-1212-H · M0-1212-J · M0-1213-A): 디스크를 빌려 씀(스왑)·커널 압박 주의/위험·오락가락·메모리 값을 못 읽음 → 텔레그램.
//   조건·되풀이 규칙 표 = docs/tower.md. 사용량 GB 는 판정에 안 씀. 상태를 저장하지 못해도(디스크 가득 · 읽기 전용) 문자는 보낸다.
//   판정·문구 = scripts/watch/mem-watch.mjs · 상태 = ~/.peer-watch/mem-alert.json.
// Air 경보 장치 감시(M0-1213-A): iMac(--target air)이 러너 all.json 의 alert_watch 를 보고, 장치가 30분 넘게 멈췄거나 문자를 못 보내면 iMac 이 문자 1건.
//   🔴 토큰·chat id 는 비밀(공개 리포) — 로그·jsonl·이슈에 찍지 않는다.
//
// 왜 막힘·메모리 경보가 `--target imac` 에서만 도나(R0-1212-H nit): `--target imac` 은 "Air 가 iMac 을 감시하는" 실행이다.
//   막힘 이벤트(--repo-dir 의 events/)와 메모리(sampleMem)는 둘 다 Air 로컬 사실이라 Air 에서 도는 이 실행에서만 볼 수 있다.
//   iMac 에서 도는 `--target air` 는 Air 의 사실을 볼 수 없고(원격) 자기 기기 사실은 이 경보의 대상이 아니다. 두 기기에서 같은 경보를 중복 발송하지 않으려는 의도적 배치.
//
// 사용법:
//   node scripts/peer-watch.mjs --target imac|air [--repo-dir DIR] [--sync] [--dry-run]
//   node scripts/peer-watch.mjs --selftest
//   node scripts/peer-watch.mjs --telegram-setup (토큰만 있을 때 getUpdates 로 chat id 를 찾아 저장 · Channels 켜기 전 1회)
//   node scripts/peer-watch.mjs --test-push      (텔레그램 시험 메시지 1건 후 종료)
// 환경변수:
//   PEER_WATCH_TEST=1           시험 모드: 임계 1분 · 제목 [시험] · 별도 키(운영 경보와 안 섞임) · push 안 함
//   PEER_WATCH_THRESHOLD_MIN=N  임계값 직접 지정 (기본 30 · 시험 모드 1)
//   PEER_WATCH_REPO             기본 CuriocityDevAi/curiocity-relay
// 종료코드: 0 정상(경보·발송 실패 여부 무관) · 2 조회 실패(상태 변화 없음) · 1 인자 오류/selftest 실패/--test-push 미발송/--telegram-setup 실패

import { execFileSync } from 'node:child_process';
import { appendFileSync, chmodSync, mkdirSync, existsSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { hostname, homedir } from 'node:os';
import { latestBlockedEventName, parseBlockedEvent } from './lib/self-update.mjs';
import { alertStateFile } from './lib/alert-beat.mjs';
import { sampleMem } from './lib/mem-sample.mjs';
import { alertWatchMessage, decideAlertWatch } from './watch/alert-watch.mjs';
import { decideMemAlert, decideReadAlert, lateMessage, memMessage, SAMPLE_STALE_MS, unreadParts, UNSAVED_NOTE, clampText } from './watch/mem-watch.mjs';

const REPO = process.env.PEER_WATCH_REPO || 'CuriocityDevAi/curiocity-relay';
const TEST = process.env.PEER_WATCH_TEST === '1';
const _thr = process.env.PEER_WATCH_THRESHOLD_MIN;
const THRESHOLD_MIN = _thr !== undefined && _thr !== '' && Number.isFinite(Number(_thr)) ? Number(_thr) : (TEST ? 1 : 30);
const LABEL = 'alert';
const JSONL_REL = 'status/alerts/peer-watch.jsonl';

export const TARGETS = {
  air: {
    name: 'AIR-M1',
    label: 'Air(사무실 · 허브 5개+러너)', short: 'Air', suspect: '정전/인터넷/러너 멈춤 의심',
    what: '상태 보고(runner-status)',
    watcher: 'IMAC-M1',
    ssh: 'ssh air uptime',
    vnc: process.env.PEER_WATCH_AIR_VNC || 'vnc://100.104.181.76',
    source: 'origin/runner-status 최신 커밋 (러너가 ~2분마다 force-push)',
    hint: '러너 확인: `ssh air \'pgrep -fl hub-runner.mjs; tail -5 ~/.hub-runner/launchd.err.log\'` · 상태 일괄: MBP 에서 `airstat`',
  },
  imac: {
    name: 'IMAC-M1',
    label: 'iMac(집 · CI)', short: 'iMac', suspect: '정전/인터넷/CI 멈춤 의심',
    what: 'ci-box heartbeat',
    watcher: 'AIR-M1',
    ssh: 'ssh imac uptime',
    vnc: process.env.PEER_WATCH_IMAC_VNC || 'vnc://100.82.115.70',
    source: 'main 의 `chore(ci-box): heartbeat` 최신 커밋 (5분마다)',
    hint: 'heartbeat 확인: `ssh imac \'launchctl list dev.curiocity.ci-box-health; tail -5 ~/Library/Logs/ci-box-health.log\'`',
  },
};

// ── 순수 판정 ──────────────────────────────────────────────────────────────
export function decide({ ageMin, thresholdMin, openIssue }) {
  const stale = ageMin > thresholdMin;
  if (stale && !openIssue) return 'alert';
  if (stale && openIssue) return 'hold';      // 중복 금지
  if (!stale && openIssue) return 'recover';
  return 'ok';
}

export function issueKey(target, test = TEST) { return `peer-watch:${target}${test ? ':test' : ''}`; }
export function marker(target, test = TEST) { return `<!-- ${issueKey(target, test)} -->`; }

const fmtKst = (d) => new Date(d.getTime() + 9 * 3600_000).toISOString().slice(5, 16).replace('T', ' ') + ' KST';
const fmtUtc = (d) => d.toISOString().slice(0, 16).replace('T', ' ') + 'Z';

export function issueTitle(target, ageMin, test = TEST) {
  const t = TARGETS[target];
  return `${test ? '[시험] ' : ''}[경보] ${t.name} ${t.what} ${Math.round(ageMin)}분 끊김`;
}

export function issueBody(target, lastAt, ageMin, thresholdMin, test = TEST) {
  const t = TARGETS[target];
  return [
    marker(target, test),
    `**${t.name}** 의 ${t.what} 가 **${Math.round(ageMin)}분** 동안 없습니다 (임계 ${thresholdMin}분).`,
    '',
    `- 마지막 보고: ${fmtKst(lastAt)} (${fmtUtc(lastAt)})`,
    `- 기준: ${t.source}`,
    `- 감지: ${t.watcher} 의 peer-watch (${hostname()}) · ${fmtKst(new Date())}`,
    '',
    '### 확인',
    `- \`${t.ssh}\` — 응답 없으면 전원·네트워크(Tailscale) 문제`,
    `- 화면공유: ${t.vnc} (Tailscale 연결 상태에서)`,
    `- ${t.hint}`,
    '',
    '보고가 다시 들어오면 이 이슈는 자동으로 코멘트 후 닫힙니다. 열려 있는 동안 같은 경보는 새로 만들지 않습니다.',
    test ? '\n> 시험 모드(PEER_WATCH_TEST=1) 이슈 — 운영 경보 아님.' : '',
  ].join('\n');
}

// ── 텔레그램 알림 ──────────────────────────────────────────────────────────
const fmtWib = (d) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(5, 16).replace('T', ' ') + ' WIB';

const envPath = () => join(homedir(), '.peer-watch', 'telegram.env');

export function readConfig() {
  let raw = '';
  try { raw = readFileSync(envPath(), 'utf8'); } catch { /* 파일 없음 */ }
  const get = (k) => (raw.match(new RegExp(`^[ \\t]*${k}[ \\t]*=(.*)$`, 'm'))?.[1] ?? '').trim().replace(/^(["'])(.*)\1$/, '$2');
  return { raw, token: get('TELEGRAM_BOT_TOKEN'), chatId: get('TELEGRAM_CHAT_ID') };
}

// 요청 URL 에 토큰이 있으므로 실패 사유는 코드·HTTP 상태만 남긴다(오류 message 는 로그 금지)
export async function telegramApi(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw Object.assign(new Error(), { name: `HTTP ${res.status}`, status: res.status, retryAfter: Number(res.headers.get('retry-after')) || 0 });
  return res.json();
}
export const failReason = (e) => e.cause?.code || e.name;

// alert·recover 만 메시지가 있음 (hold·ok = null)
// 문구 원칙: 어느 기기(장소·역할) · 무엇이 · 어떻게 · 그래서 할 일/원인 후보
const hmWib = (d) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(11, 16) + ' WIB';
export function pushMessage({ action, target, lastAt, url, thresholdMin = THRESHOLD_MIN, test = TEST, now = new Date() }) {
  if (action !== 'alert' && action !== 'recover') return null;
  const t = TARGETS[target];
  const head = action === 'alert'
    ? `[경보] ${t.label}가 ${thresholdMin}분째 GitHub 에 상태 보고 없음 — 마지막 보고 ${hmWib(lastAt)} · ${t.suspect}`
    : `[복구] ${t.short} 상태 보고 다시 들어옴 (${hmWib(now)})`;
  return [`${test ? '[시험] ' : ''}${head}`, url].join('\n');
}

// 던지지 않음 — 발송이 실패해도 감시는 계속. 결과: 'sent' | 'no-config' | 'failed'
export async function sendTelegram(text) {
  const { token, chatId } = readConfig();
  if (!token || !chatId) return 'no-config';
  try {
    await telegramApi(token, 'sendMessage', { chat_id: chatId, text: clampText(text) });
    return 'sent';
  } catch (e) {
    console.error(`[peer-watch] 텔레그램 발송 실패: ${failReason(e)}`);
    return 'failed';
  }
}

// 봇에게 온 최근 1:1 메시지의 chat id 를 telegram.env 에 기록. 값은 출력하지 않는다.
// offset 을 안 보내므로 메시지는 소비되지 않음(다른 기기에서도 같은 메시지로 setup 가능)
async function telegramSetup() {
  const { raw, token, chatId } = readConfig();
  if (!token) { console.log('토큰 없음: ~/.peer-watch/telegram.env 에 TELEGRAM_BOT_TOKEN= 줄을 먼저 넣으세요'); return 1; }
  if (chatId) { chmodSync(envPath(), 0o600); console.log('chat id 이미 있음 — 다시 찾으려면 TELEGRAM_CHAT_ID 줄을 지우고 실행'); return 0; }
  let updates;
  try {
    updates = (await telegramApi(token, 'getUpdates', {})).result;
  } catch (e) {
    console.error(`[peer-watch] getUpdates 실패: ${failReason(e)} (401=토큰 오류 · 409=다른 곳에서 이 봇을 polling 중)`);
    return 1;
  }
  const chat = (updates || []).map((u) => u.message?.chat).filter((c) => c?.type === 'private').pop();
  if (!chat) { console.log('봇에게 아무 메시지나 보낸 뒤 다시 실행'); return 1; }
  const rest = raw.split('\n').filter((l) => l.trim() && !/^\s*TELEGRAM_CHAT_ID\s*=/.test(l));
  writeFileSync(envPath(), [...rest, `TELEGRAM_CHAT_ID=${chat.id}`, ''].join('\n'));
  chmodSync(envPath(), 0o600);
  console.log('chat id 저장됨');
  return 0;
}

// ── gh / git 래퍼 ──────────────────────────────────────────────────────────
function gh(args, opts = {}) {
  return execFileSync('gh', args, { stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000, ...opts }).toString().trim();
}

export function lastReportAt(target) {
  if (target === 'air') {
    const iso = gh(['api', `repos/${REPO}/commits/runner-status`, '--jq', '.commit.committer.date']);
    return new Date(iso);
  }
  // iMac: imac.json 을 건드린 최신 main 커밋 중 heartbeat 메시지
  const out = gh(['api', `repos/${REPO}/commits?sha=main&path=status/ci-box/imac.json&per_page=10`,
    '--jq', '[.[] | select(.commit.message | startswith("chore(ci-box): heartbeat"))][0].commit.committer.date']);
  if (!out || out === 'null') throw new Error('heartbeat 커밋 없음');
  return new Date(out);
}

// 열린 경보 이슈 전부. gh issue list 는 생성 직후 몇 초간 새 이슈를 못 보여줌(실측 M1-1211-E: 연속 실행에서 중복 #230·#231)
//   → 직전에 만든 이슈 번호를 로컬(~/.peer-watch/<key>.json)에 기억해 issue view(즉시 일관)로도 확인.
function memoPath(target) { return join(homedir(), '.peer-watch', `${issueKey(target).replace(/:/g, '_')}.json`); }
function findOpenIssues(target) {
  const raw = gh(['issue', 'list', '-R', REPO, '--label', LABEL, '--state', 'open', '--limit', '100', '--json', 'number,title,body']);
  const m = marker(target);
  const list = JSON.parse(raw || '[]').filter((i) => (i.body || '').includes(m)).map((i) => i.number);
  try {
    const memo = JSON.parse(readFileSync(memoPath(target), 'utf8'));
    if (memo.issue && !list.includes(memo.issue)) {
      const st = gh(['issue', 'view', String(memo.issue), '-R', REPO, '--json', 'state', '--jq', '.state']);
      if (st === 'OPEN') list.push(memo.issue);
    }
  } catch { /* 메모 없음 */ }
  return list.sort((a, b) => a - b);
}
function rememberIssue(target, issue) {
  const p = memoPath(target);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify({ issue, at: new Date().toISOString() }) + '\n');
}

function ensureLabel() {
  try {
    gh(['label', 'create', LABEL, '-R', REPO, '--color', 'B60205', '--description', '기기 감시 경보 (peer-watch)']);
  } catch (e) {
    if (!/already exists/i.test(e.stderr?.toString() || '')) throw e;
  }
}

function git(dir, args, timeout = 30_000) {
  return execFileSync('git', ['-C', dir, ...args], { stdio: ['ignore', 'pipe', 'pipe'], timeout }).toString().trim();
}

// 상태 변화 1줄 기록. --sync: main 최신으로 맞춘 뒤 append → commit → push (충돌 시 다시 맞추고 재시도 · 최대 3회)
function recordTransition(repoDir, entry, { sync }) {
  const line = JSON.stringify(entry) + '\n';
  const file = join(repoDir, JSONL_REL);
  const append = () => { mkdirSync(dirname(file), { recursive: true }); appendFileSync(file, line); };
  if (!sync) { append(); return 'local'; }
  for (let i = 0; i < 3; i++) {
    try {
      git(repoDir, ['fetch', '--depth=1', 'origin', 'main']);
      git(repoDir, ['reset', '--hard', 'origin/main']);
      append();
      git(repoDir, ['add', JSONL_REL]);
      git(repoDir, ['-c', 'user.name=peer-watch', '-c', 'user.email=peer-watch@curiocity.local',
        'commit', '-m', `chore(peer-watch): ${entry.target} ${entry.action} ${entry.age_min}분`]);
      git(repoDir, ['push', 'origin', 'HEAD:main']);
      return 'pushed';
    } catch (e) {
      console.error(`[peer-watch] jsonl push 실패 ${i + 1}/3: ${(e.stderr?.toString() || e.message).split('\n')[0]}`);
    }
  }
  return 'push-failed';
}

// ── 1회 실행 ───────────────────────────────────────────────────────────────
export async function runOnce({ target, repoDir, sync, dryRun, now = new Date() }) {
  const t = TARGETS[target];
  let lastAt, opens;
  try {
    lastAt = lastReportAt(target);
    if (Number.isNaN(lastAt.getTime())) throw new Error('시각 파싱 실패');
    opens = findOpenIssues(target);
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message || '').split('\n')[0];
    console.log(JSON.stringify({ at: now.toISOString(), target, action: 'error', error: msg }));
    return { action: 'error', code: 2 };
  }
  const ageMin = Math.round(((now - lastAt) / 60_000) * 10) / 10;
  const action = decide({ ageMin, thresholdMin: THRESHOLD_MIN, openIssue: opens.length ? opens[0] : null });
  const entry = {
    at: now.toISOString(), target, name: t.name, watcher: hostname(), action,
    last_report_at: lastAt.toISOString(), age_min: ageMin, threshold_min: THRESHOLD_MIN,
    test: TEST || undefined, issue: opens[0], open_issues: opens.length > 1 ? opens : undefined,
  };

  if (!dryRun && action === 'alert') {
    ensureLabel();
    const url = gh(['issue', 'create', '-R', REPO, '--label', LABEL,
      '--title', issueTitle(target, ageMin), '--body', issueBody(target, lastAt, ageMin, THRESHOLD_MIN)]);
    entry.issue = Number(url.split('/').pop());
    entry.url = url;
    rememberIssue(target, entry.issue);
  } else if (!dryRun && action === 'recover') {
    for (const n of opens) {   // 혹시 남은 중복까지 모두 닫음
      gh(['issue', 'comment', String(n), '-R', REPO, '--body',
        `복구 — ${t.name} ${t.what} 다시 들어옴 · 마지막 보고 ${fmtKst(lastAt)} (${ageMin}분 전) · peer-watch(${hostname()}) 자동 close`]);
      gh(['issue', 'close', String(n), '-R', REPO, '--reason', 'completed']);
    }
  }

  if (!dryRun && (action === 'alert' || action === 'recover')) {
    // 푸시를 jsonl push(느릴 수 있음)보다 먼저
    const url = entry.url || `https://github.com/${REPO}/issues/${entry.issue}`;
    entry.push = await sendTelegram(pushMessage({ action, target, lastAt, url }));
    const dir = repoDir || join(homedir(), '.peer-watch');
    entry.jsonl = recordTransition(dir, entry, { sync: sync && !TEST && !!repoDir });
  }
  console.log(JSON.stringify(entry));
  return { action, code: 0, entry };
}

// ── 러너 새 버전 설치 막힘 ─────────────────────────────────────────────────
const BLOCKED_FRESH_MS = 60 * 60_000;      // 러너는 막혀 있는 동안 10분마다 기록 → 1시간 넘게 없으면 지난 일
const BLOCKED_REPEAT_MS = 24 * 60 * 60_000;

export function blockedMessage(ev) {
  return `[Air] 러너 새 버전 설치가 시험 실패로 막힘 — ${ev.test} · 옛 버전 ${ev.version} 로 계속 동작 중`;
}

/** 결과: null(알릴 것 없음) | 'dry-run' | sendTelegram 결과. 보낸 것만 기억하므로 실패하면 다음 5분에 다시 시도. */
export async function checkRunnerBlocked({ repoDir, dryRun, now = new Date() }) {
  const dir = join(repoDir, 'events');
  const name = existsSync(dir) ? latestBlockedEventName(readdirSync(dir)) : null;
  const ev = name && parseBlockedEvent(name, readFileSync(join(dir, name), 'utf8'));
  if (!ev || now - ev.atMs > BLOCKED_FRESH_MS) return null;
  const memoFile = join(homedir(), '.peer-watch', 'runner-blocked.json');
  const key = `${ev.version}|${ev.test}`;
  try {
    const memo = JSON.parse(readFileSync(memoFile, 'utf8'));
    if (memo.key === key && now - Date.parse(memo.at) < BLOCKED_REPEAT_MS) return null;
  } catch { /* 처음 */ }
  if (dryRun) return 'dry-run';
  const push = await sendTelegram(blockedMessage(ev));
  if (push === 'sent') {
    mkdirSync(dirname(memoFile), { recursive: true });
    writeFileSync(memoFile, JSON.stringify({ key, at: now.toISOString() }) + '\n');
  }
  console.log(JSON.stringify({ at: now.toISOString(), action: 'runner-blocked', test: ev.test, version: ev.version, push }));
  return push;
}

// ── 이 기기 메모리 경보 (M1-1212-H · 기준 교체 M0-1212-H · J) ─────────────────
const RUNNER_FRESH_MS = 10 * 60_000;

/** 지금 도는 것 — 이 기기의 러너 기록(all.json)과 설계심 상시 서버 state. 못 읽으면 null(모름). */
export function readRunning({ home = homedir(), now = new Date() } = {}) {
  const json = (...p) => { try { return JSON.parse(readFileSync(join(home, '.hub-runner', ...p), 'utf8')); } catch { return null; } };
  const all = json('status-wt', 'all.json');
  const sim = json('sim-always-on', 'state.json');
  const fresh = all?.hubs && now - Date.parse(all.at) < RUNNER_FRESH_MS;
  return {
    hubs: fresh ? Object.entries(all.hubs).filter(([, v]) => v?.current).map(([hub, v]) => ({ hub, id: v.current })) : null,
    sim: sim ? !!sim.live?.slot : null,
  };
}

// 상태 파일: 임시 파일에 쓰고 바꿔치기 — 디스크가 가득 차도 앞 상태가 빈 파일로 망가지지 않는다.
function readState(file) {
  try {
    const v = JSON.parse(readFileSync(file, 'utf8'));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
const tmpState = (file, value) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(`${file}.tmp`, JSON.stringify(value) + '\n'); };
/** 던지지 않음. 실패 사유(코드) | null */
function saveState(file, value) {
  try { tmpState(file, value); renameSync(`${file}.tmp`, file); return null; } catch (e) { return e.code || e.name; }
}
/** 문자를 보내기 전에 저장이 될지 미리 본다(본 파일의 수정 시각은 안 건드린다 — 그 시각은 "끝까지 돌았다" 는 뜻). */
function probeState(file, value) {
  try { tmpState(file, value); unlinkSync(`${file}.tmp`); return null; } catch (e) { return e.code || e.name; }
}
/** 저장된 상태가 이상해 판정이 예외를 던지면 상태를 버리고 한 번 더. */
function judge(decide, prev, onReset) {
  try { return decide(prev); } catch (e) { onReset(e); return decide(undefined); }
}

/**
 * 읽기 실패 경보와 압박·스왑 경보를 따로 판정한다(하나가 막혀도 다른 하나는 나간다).
 * 상태 파일 = { ...압박·스왑 상태, read: 읽기 상태, unsent: 못 보낸 문자 | null }. 이 파일의 수정 시각이 "장치가 마지막으로 끝까지 돈 때" 다(lib/alert-beat.mjs).
 * 보낸 뒤에만 "알림" 으로 저장하고, 발송 실패면 관측만 저장해 다음 5분에 다시 시도. 그 사이 위험이 지나갔으면 못 보낸 문자를 늦게라도 보낸다.
 * 🔴 저장 실패는 문자를 막지 않는다. 저장할 수 없는 동안: 위험은 5분마다 되풀이(침묵보다 낫다) · 나머지는 매시 첫 확인에만.
 * 결과: 보낸(보낼) 문자 [{ kind, push }] · push = 'dry-run' | sendTelegram 결과. 보낼 것 없으면 [].
 */
export async function checkLocalMemory({ device, dryRun, now = new Date(), mem, stateFile = alertStateFile(), running, send = sendTelegram } = {}) {
  mem = mem === undefined ? await sampleMem() : mem;
  const nowMs = now.getTime();
  const log = (o) => console.log(JSON.stringify({ at: now.toISOString(), ...o }));
  const { read, unsent: savedUnsent, ...alert } = readState(stateFile);
  let unsent = savedUnsent && typeof savedUnsent.text === 'string' ? savedUnsent : null;
  let saveError = dryRun ? null : probeState(stateFile, { ...alert, read, unsent });
  const canSave = !saveError;
  const save = (next) => { if (!dryRun) saveError = saveState(stateFile, next) || saveError; };
  const onReset = (e) => log({ action: 'mem-state-reset', error: e.message });
  const missing = unreadParts(mem, nowMs);
  if (missing.length) log({ action: 'mem-read-failed', missing, read_error: mem?.read_error ?? null });
  const stale = !!mem && nowMs - Date.parse(mem.at) > SAMPLE_STALE_MS;
  const out = [];
  const deliver = async (kind, text) => {
    if (dryRun) { out.push({ kind, push: 'dry-run' }); return false; }
    const push = await send(canSave ? text : `${text}\n${UNSAVED_NOTE}`);
    out.push({ kind, push });
    log({ action: 'mem-alert', kind, pressure: mem?.pressure, used_gb: mem?.used_gb, swap_gb: mem?.swap_used_gb, push, save_error: saveError ?? undefined });
    return push === 'sent';
  };
  const run = async (d) => {
    if (!d.kind) return d.state;
    // 저장이 막히면 "풀림" 을 보냈다는 표시도 못 남겨 되풀이된다 — 저장될 때까지 미룬다
    if (!canSave && (d.kind === 'recover' || d.kind === 'read-recover')) return d.observed;
    if (!canSave && d.kind !== 'pressure-critical' && now.getUTCMinutes() >= 5) return d.observed;
    const text = memMessage(d.kind, mem, { device, nowMs, info: d.info, running: running ?? readRunning({ now }) });
    const ok = await deliver(d.kind, text);
    // "못 읽음·다시 읽힘" 이 못 보낸 위험 문자를 지우거나 덮지 않게 — 그 문자는 다음 확인에서 늦게라도 간다
    const keep = unsent && d.kind.startsWith('read-') && !String(unsent.kind).startsWith('read-');
    if (!dryRun && !keep) unsent = ok ? null : { since: unsent?.since ?? nowMs, at: nowMs, kind: d.kind, result: out.at(-1).push, text };
    return ok ? d.state : d.observed;
  };
  const sent = Array.isArray(alert.sent) ? alert.sent : [];
  const nextRead = await run(judge((prev) => decideReadAlert(prev, mem, nowMs, { sent }), read, onReset));
  // 못 읽음 문자도 하루 상한에 센다
  const counted = out.some((o) => o.push === 'sent') ? { ...alert, sent: [...sent, nowMs] } : alert;
  save({ ...counted, read: nextRead, unsent });   // 첫 문자를 보낸 뒤 죽어도 같은 문자가 두 번 안 가게 바로 저장
  const nextAlert = await run(judge((prev) => decideMemAlert(prev, stale ? null : mem, nowMs, { canSave }), counted, onReset));
  let late = [];
  if (unsent && !out.length && await deliver('late', lateMessage(unsent, mem, nextAlert?.sent))) {
    // 늦게 간 "위험" 도 알린 것 — 아니면 다음 위험 때 간격 없이 또 시도해 하루 20통을 넘는다
    if (unsent.kind === 'pressure-critical' && nextAlert) nextAlert.critSent = nowMs;
    unsent = null; late = [nowMs];
  }
  save({ ...nextAlert, ...(late.length && { sent: [...(nextAlert?.sent ?? []), ...late] }), read: nextRead, unsent });
  if (saveError) log({ action: 'mem-state-save-failed', error: saveError });
  return out;
}

// ── iMac → Air 경보 장치 감시 (M0-1213-A) ─────────────────────────────────────
function fetchAirStatus() {
  return JSON.parse(gh(['api', `repos/${REPO}/contents/all.json?ref=runner-status`, '-H', 'Accept: application/vnd.github.raw+json']));
}

/** 결과: null(보낼 것 없음) | { kind, push }. 텔레그램만 쓴다(이슈를 만들지 않는다). */
export async function checkAlertWatch({ device, dryRun, now = new Date(), all, stateFile = join(homedir(), '.peer-watch', 'air-alert-watch.json'), send = sendTelegram } = {}) {
  all = all === undefined ? fetchAirStatus() : all;
  const nowMs = now.getTime();
  const d = decideAlertWatch(readState(stateFile), all, nowMs);
  if (dryRun) return d.kind ? { kind: d.kind, push: 'dry-run' } : null;
  if (!d.kind) { if (d.state !== d.observed) saveState(stateFile, d.state); return null; }
  const text = alertWatchMessage(d.kind, all, { device, info: d.info, nowMs });
  const push = await send(probeState(stateFile, d.observed) ? `${text}\n${UNSAVED_NOTE}` : text);
  const saveError = push === 'sent' ? saveState(stateFile, d.state) : null;
  console.log(JSON.stringify({ at: now.toISOString(), action: 'alert-watch', kind: d.kind, push, save_error: saveError ?? undefined }));
  return { kind: d.kind, push };
}

// ── selftest (네트워크 없음) ───────────────────────────────────────────────
// --sync 경로 검증: 로컬 bare repo(=origin) + 얕은 clone · 경쟁 push 1회 끼워 재시도 확인 (네트워크 없음)
function selftestSync() {
  const tmp = execFileSync('mktemp', ['-d']).toString().trim();
  const sh = (args, cwd = tmp) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  const id = ['-c', 'user.name=t', '-c', 'user.email=t@t'];
  sh(['init', '-q', '--bare', '-b', 'main', 'origin.git']);
  sh(['clone', '-q', `file://${tmp}/origin.git`, 'seed']);
  writeFileSync(join(tmp, 'seed', 'a.txt'), '1\n');
  sh(['add', '.'], join(tmp, 'seed')); sh([...id, 'commit', '-qm', 'init'], join(tmp, 'seed')); sh(['push', '-q', 'origin', 'HEAD:main'], join(tmp, 'seed'));
  sh(['clone', '-q', '--depth=1', `file://${tmp}/origin.git`, 'watch']);
  const watch = join(tmp, 'watch');
  let fail = 0;
  const r1 = recordTransition(watch, { target: 'imac', action: 'alert', age_min: 31 }, { sync: true });
  // 다른 기기가 그 사이 main 에 push (watch clone 은 뒤처짐)
  writeFileSync(join(tmp, 'seed', 'a.txt'), '2\n');
  sh(['pull', '-q', 'origin', 'main'], join(tmp, 'seed'));
  writeFileSync(join(tmp, 'seed', 'a.txt'), '3\n');
  sh([...id, 'commit', '-qam', 'other'], join(tmp, 'seed')); sh(['push', '-q', 'origin', 'HEAD:main'], join(tmp, 'seed'));
  const r2 = recordTransition(watch, { target: 'imac', action: 'recover', age_min: 2 }, { sync: true });
  const remote = execFileSync('git', ['--git-dir', join(tmp, 'origin.git'), 'show', `main:${JSONL_REL}`]).toString().trim().split('\n');
  const log = execFileSync('git', ['--git-dir', join(tmp, 'origin.git'), 'log', '--format=%s', 'main']).toString();
  if (r1 !== 'pushed' || r2 !== 'pushed') { fail++; console.error(`FAIL sync 결과 ${r1}/${r2}`); }
  if (remote.length !== 2) { fail++; console.error(`FAIL origin jsonl 줄 수 ${remote.length} ≠ 2`); }
  if (!log.includes('other')) { fail++; console.error('FAIL 다른 기기 커밋 유실'); }
  execFileSync('rm', ['-rf', tmp]);
  console.log(fail ? `selftest-sync FAIL ${fail}` : 'selftest-sync OK 3/3');
  return fail ? 1 : 0;
}

function selftest() {
  const cases = [
    [{ ageMin: 31, thresholdMin: 30, openIssue: null }, 'alert'],
    [{ ageMin: 31, thresholdMin: 30, openIssue: { number: 1 } }, 'hold'],
    [{ ageMin: 3, thresholdMin: 30, openIssue: { number: 1 } }, 'recover'],
    [{ ageMin: 3, thresholdMin: 30, openIssue: null }, 'ok'],
    [{ ageMin: 30, thresholdMin: 30, openIssue: null }, 'ok'],
    [{ ageMin: 1.5, thresholdMin: 1, openIssue: null }, 'alert'],
  ];
  let fail = 0;
  for (const [input, want] of cases) {
    const got = decide(input);
    if (got !== want) { fail++; console.error(`FAIL decide(${JSON.stringify(input)}) = ${got} ≠ ${want}`); }
  }
  if (issueKey('air', true) === issueKey('air', false)) { fail++; console.error('FAIL 시험 키가 운영 키와 같음'); }
  const title = issueTitle('air', 42.4, false);
  if (title !== '[경보] AIR-M1 상태 보고(runner-status) 42분 끊김') { fail++; console.error(`FAIL title: ${title}`); }
  const body = issueBody('imac', new Date('2026-12-11T09:00:00Z'), 35, 30, false);
  for (const need of ['<!-- peer-watch:imac -->', 'ssh imac uptime', 'vnc://', '12-11 18:00 KST']) {
    if (!body.includes(need)) { fail++; console.error(`FAIL body 에 ${need} 없음`); }
  }
  console.log(fail ? `selftest FAIL ${fail}` : `selftest OK ${cases.length + 3}/${cases.length + 3}`);
  return fail ? 1 : 0;
}

// ── CLI ───────────────────────────────────────────────────────────────────
async function main(argv) {
  if (argv.includes('--telegram-setup')) return telegramSetup();
  if (argv.includes('--test-push')) {
    const r = await sendTelegram(`[시험] 텔레그램 경로 확인\npeer-watch (${hostname()}) · ${fmtWib(new Date())}`);
    console.log({ sent: '텔레그램 시험 메시지 발송됨 — 폰 수신 확인', 'no-config': '텔레그램 설정 없음: ~/.peer-watch/telegram.env (토큰·chat id)', failed: '텔레그램 시험 메시지 실패' }[r]);
    return r === 'sent' ? 0 : 1;
  }
  if (argv.includes('--selftest')) return selftest() || selftestSync();
  const get = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const target = get('--target');
  if (!TARGETS[target]) { console.error('usage: peer-watch.mjs --target imac|air [--repo-dir DIR] [--sync] [--dry-run]'); return 1; }
  const repoDir = get('--repo-dir');
  if (repoDir && !existsSync(repoDir)) {
    if (argv.includes('--sync')) { console.error(`repo-dir 없음: ${repoDir}`); return 1; }
    mkdirSync(repoDir, { recursive: true });
  }
  const dryRun = argv.includes('--dry-run');
  if (target === 'imac' && repoDir && !TEST) {
    try { await checkRunnerBlocked({ repoDir, dryRun }); } catch (e) { console.error(`[peer-watch] 러너 막힘 확인 실패: ${e.message}`); }
  }
  if (target === 'imac' && !TEST) {
    try { await checkLocalMemory({ device: TARGETS.air.short, dryRun }); } catch (e) { console.error(`[peer-watch] 메모리 확인 실패: ${e.message}`); }
  }
  const r = await runOnce({ target, repoDir, sync: argv.includes('--sync'), dryRun });
  // 'ok' 일 때만: 보고가 끊겼거나 막 돌아온 참이면 Air 가 켜지는 중이라 경보 장치 기록도 아직 낡아 있다 — 다음 5분에 본다.
  if (target === 'air' && !TEST && r.action === 'ok') {
    try { await checkAlertWatch({ device: TARGETS.air.short, dryRun }); } catch (e) { console.error(`[peer-watch] Air 경보 장치 확인 실패: ${(e.stderr?.toString() || e.message).split('\n')[0]}`); }
  }
  return r.code;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(await main(process.argv.slice(2)));
