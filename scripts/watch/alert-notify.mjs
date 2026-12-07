// scripts/watch/alert-notify.mjs  M2-1207-H
// 맥북 알림 — 의미 있는 것만, 누르면 임시방편/근본 해결
//
// 사용: const n = new AlertNotifier(); n.update(currentAlerts, ctx);

import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import {
  existsSync, mkdirSync, readFileSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// 타이밍 상수 — 테스트에서도 import
export const INCIDENT_DELAY_MS = 5 * 60_000;    // 5분 지속 후 첫 알림
export const BLINK_WINDOW_MS = 10 * 60_000;     // 10분 깜빡임 내성 (꺼졌다 켜져도 같은 사건)
export const RENOTIFY_INTERVAL_MS = 60 * 60_000; // 60분 재알림
export const LOCK_TAKEOVER_MS = 2 * 60_000;     // 락 소유자 사망 후 2분 뒤 인수

// 알림 보낼 경보 종류 (나머지는 tower 화면에만)
export const NOTIFY_TYPES = new Set([
  'needs_human',           // 러너 멈춤
  'git_conflict',          // relay 충돌
  'heartbeat_timeout',     // 러너 응답 없음 (heartbeat 10분+)
  'main_ci_failure',       // main CI 빨강
  'main_ci_start_failure', // main CI 워크플로 오류
  'hub_question',          // 허브 Kyu 결정 대기
]);

// CI 타입: 2회 연속 감지 후 인시던트 타이머 시작
const CI_TYPES = new Set(['main_ci_failure', 'main_ci_start_failure']);

/**
 * 종류별 임시방편/근본 해결 상수 표.
 * - temp: 지금 당장 할 수 있는 임시 조치
 * - fix:  근본 해결 (복사해서 붙여넣을 명령 포함)
 * - Kyu 손이 필요 없는 항목은 "Kyu 할 일 없음 — 오케가 감시 중" 명시.
 */
export const ALERT_RULES = {
  needs_human: {
    title: '러너 멈춤',
    temp: 'relay 폴더 확인: `cd ~/projects/curiocity-relay && git status`\n충돌 파일 삭제 후: `git add -A && git commit -m "cleanup: 충돌 파일 제거" && git push origin HEAD:main`',
    fix: '러너 재시작: `node ~/projects/curiocity-relay/scripts/hub-runner.mjs`',
  },
  git_conflict: {
    title: 'relay 충돌',
    temp: '충돌 파일 복원: `cd ~/projects/curiocity-relay && git checkout HEAD -- <파일>`\n또는 삭제 후: `git add -A && git commit -m "cleanup: 충돌 파일 제거" && git push origin HEAD:main`',
    fix: '러너 재시작: `node ~/projects/curiocity-relay/scripts/hub-runner.mjs`',
  },
  heartbeat_timeout: {
    title: '러너 응답 없음',
    temp: 'Mac 화면 깨우기 · tmux 세션 확인: `tmux ls`\n러너 살아있으면: `tmux attach`',
    fix: '러너 재설치: `bash ~/.hub-runner/bin/hub-runner-install.sh`',
  },
  main_ci_failure: {
    title: 'main CI 실패',
    temp: 'Kyu 할 일 없음 — 오케가 감시 중. 급하면 이 창을 오케에게 붙여넣기',
    fix: '실패 커밋 확인: `gh run list --branch main`\n수정 후 PR · 머지 전 CI 녹색 확인',
  },
  main_ci_start_failure: {
    title: 'main CI 워크플로 오류',
    temp: 'Kyu 할 일 없음 — 오케가 감시 중. 급하면 이 창을 오케에게 붙여넣기',
    fix: '워크플로 파일 오류 확인: `cat .github/workflows/ci.yml`\n`gh workflow view`',
  },
  hub_question: {
    title: '허브 결정 대기',
    temp: '클레임 확인: `cat ~/projects/curiocity-relay/status/claims/<ID>.json`',
    fix: 'QUESTION 답변 후 허브 재개 — 허브 터미널에서 답변 입력\n또는 오케에게 판단 위임',
  },
};

/**
 * 경보 메시지에서 사건 키(stable identifier) 추출.
 * 경과 시간·숫자 등 가변 부분 제거 후 type + origin 조합.
 */
function extractIncidentKey(type, msg) {
  if (type === 'heartbeat_timeout' || type === 'needs_human') {
    return type;
  }
  if (type === 'git_conflict') {
    // "relay 충돌 · 파일: a.mjs, b.mjs" → 파일 목록 정렬
    const m = msg.match(/파일:\s*(.+)$/);
    const files = m ? m[1].split(',').map(s => s.trim()).sort().join(',') : '';
    return `${type}:${files}`;
  }
  if (type === 'main_ci_failure' || type === 'main_ci_start_failure') {
    // "storeport main CI 실패 · abc1234 · 5분 전" → repo 이름만
    const m = msg.match(/^(\S+)\s+main CI/);
    return `${type}:${m ? m[1] : ''}`;
  }
  if (type === 'hub_question') {
    // "허브 결정 대기 · m2 · M2-1207-H" → hub:id
    const m = msg.match(/·\s*(\w+)\s+·\s*(\S+)$/);
    return m ? `${type}:${m[1]}:${m[2]}` : type;
  }
  // 기타: type + msg 앞 50자 해시
  const h = createHash('md5').update(type + ':' + msg.slice(0, 50)).digest('hex').slice(0, 6);
  return `${type}:${h}`;
}

/**
 * WIB (UTC+7) 기준 날짜 문자열 YYYYMMDD
 */
function wibDateStr(nowMs) {
  const d = new Date(nowMs + 7 * 3600 * 1000);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
}

/**
 * WIB HH:MM 시각 문자열
 */
function wibTimeStr(ms) {
  const d = new Date(ms + 7 * 3600 * 1000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

/**
 * 사건 상세 .md 파일 내용 생성.
 * @param {object} opts
 */
function buildDetailMd({ type, msg, key, startMs, nowMs, allJson, runnerLogLines }) {
  const rule = ALERT_RULES[type] || { title: type, temp: '-', fix: '-' };
  const elapsedMin = Math.round((nowMs - startMs) / 60000);
  const sinceStr = `${wibTimeStr(startMs)} (${elapsedMin}분째)`;

  const gitStateStr = allJson?.git_state
    ? JSON.stringify(allJson.git_state, null, 2)
    : '(없음)';

  const logSection = (runnerLogLines && runnerLogLines.length > 0)
    ? runnerLogLines.slice(-20).join('\n')
    : '(없음)';

  return [
    `${rule.title} · ${msg}`,
    `언제부터: ${sinceStr}`,
    `임시방편: ${rule.temp}`,
    `근본 해결: ${rule.fix}`,
    ``,
    `상태 근거: all.json git_state`,
    '```json',
    gitStateStr,
    '```',
    ``,
    `러너 로그 마지막 20줄:`,
    logSection,
  ].join('\n');
}

/**
 * 사건 key 에서 파일명용 짧은 id 생성 (날짜-타입-6자해시).
 */
function detailFileName(type, key, nowMs) {
  const date = wibDateStr(nowMs);
  const hash = createHash('md5').update(key).digest('hex').slice(0, 6);
  const safeType = type.replace(/_/g, '-');
  return `${date}-${safeType}-${hash}.md`;
}

/**
 * process alive 확인 (죽은 프로세스 → false).
 */
function isPidAlive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

export class AlertNotifier {
  /**
   * @param {object} opts
   * @param {string}   [opts.alertsDir]     알림 파일 디렉터리 (기본: ~/.hub-runner/alerts)
   * @param {string}   [opts.termNotifier]  terminal-notifier 경로
   * @param {()=>number} [opts.nowFn]       테스트용 시각 주입
   * @param {number}   [opts.incidentDelayMs]
   * @param {number}   [opts.blinkWindowMs]
   * @param {number}   [opts.renotifyIntervalMs]
   * @param {number}   [opts.lockTakeoverMs]
   */
  constructor({
    alertsDir = join(homedir(), '.hub-runner', 'alerts'),
    termNotifier = '/opt/homebrew/bin/terminal-notifier',
    nowFn = Date.now,
    incidentDelayMs = INCIDENT_DELAY_MS,
    blinkWindowMs = BLINK_WINDOW_MS,
    renotifyIntervalMs = RENOTIFY_INTERVAL_MS,
    lockTakeoverMs = LOCK_TAKEOVER_MS,
  } = {}) {
    this.alertsDir = alertsDir;
    this.termNotifier = termNotifier;
    this.nowFn = nowFn;
    this.incidentDelayMs = incidentDelayMs;
    this.blinkWindowMs = blinkWindowMs;
    this.renotifyIntervalMs = renotifyIntervalMs;
    this.lockTakeoverMs = lockTakeoverMs;
    this._lockFile = join(alertsDir, 'notify.lock');
    this._stateFile = join(alertsDir, 'state.json');
    this._isOwner = false;
  }

  _ensureDir() {
    if (!existsSync(this.alertsDir)) mkdirSync(this.alertsDir, { recursive: true });
  }

  _loadState() {
    try {
      if (existsSync(this._stateFile)) {
        return JSON.parse(readFileSync(this._stateFile, 'utf8'));
      }
    } catch {}
    return { incidents: {} };
  }

  _saveState(state) {
    try {
      this._ensureDir();
      writeFileSync(this._stateFile, JSON.stringify(state, null, 2) + '\n', 'utf8');
    } catch {}
  }

  _loadLock() {
    try {
      if (existsSync(this._lockFile)) {
        return JSON.parse(readFileSync(this._lockFile, 'utf8'));
      }
    } catch {}
    return null;
  }

  _writeLock(nowMs) {
    try {
      this._ensureDir();
      writeFileSync(this._lockFile, JSON.stringify({ pid: process.pid, at: nowMs }), 'utf8');
    } catch {}
  }

  /**
   * 락 획득 시도. 소유하면 true, 아니면 false.
   */
  _tryAcquireLock(nowMs) {
    const lock = this._loadLock();
    if (!lock) {
      this._writeLock(nowMs);
      this._isOwner = true;
      return true;
    }
    if (lock.pid === process.pid) {
      // 갱신
      this._writeLock(nowMs);
      this._isOwner = true;
      return true;
    }
    // 다른 프로세스 소유 — 살아있는지 확인
    const alive = isPidAlive(lock.pid);
    const age = nowMs - (lock.at || 0);
    if (!alive && age >= this.lockTakeoverMs) {
      this._writeLock(nowMs);
      this._isOwner = true;
      return true;
    }
    this._isOwner = false;
    return false;
  }

  _writeDetailFile(type, key, msg, startMs, nowMs, allJson, runnerLogLines) {
    this._ensureDir();
    const fname = detailFileName(type, key, nowMs);
    const fpath = join(this.alertsDir, fname);
    const content = buildDetailMd({ type, msg, key, startMs, nowMs, allJson, runnerLogLines });
    try { writeFileSync(fpath, content, 'utf8'); } catch {}
    return fpath;
  }

  _send(title, body, detailPath) {
    if (process.platform !== 'darwin') return;
    const safeTitle = title.replace(/"/g, "'");
    const safeBody = body.replace(/"/g, "'");
    if (existsSync(this.termNotifier)) {
      const fileUrl = `file://${encodeURI(detailPath)}`;
      execFile(this.termNotifier, [
        '-title', safeTitle,
        '-message', safeBody,
        '-open', fileUrl,
      ], { timeout: 5000 }, () => {});
    } else {
      // osascript 폴백: 본문에 상세 파일 경로 포함
      const msg = `${safeBody} [상세: ${detailPath}]`;
      execFile('osascript', ['-e', `display notification "${msg}" with title "${safeTitle}"`], { timeout: 3000 }, () => {});
    }
  }

  /**
   * 알림 발송 로직 메인.
   * @param {Array<{type:string, msg:string}>} currentAlerts  이번 tick 에 활성인 경보
   * @param {object} [ctx]
   * @param {object} [ctx.allJson]           all.json 파싱 결과 (상세 파일용)
   * @param {string[]} [ctx.runnerLogLines]  러너 로그 마지막 N줄 (상세 파일용)
   * @returns {{ sent: Array<{key:string, type:string, resolved:boolean}> }}
   */
  update(currentAlerts, ctx = {}) {
    const nowMs = this.nowFn();
    this._ensureDir();
    const isOwner = this._tryAcquireLock(nowMs);
    const state = this._loadState();
    const incidents = state.incidents || {};
    const sent = [];

    // 현재 tick 에서 NOTIFY_TYPES 에 속하는 경보만
    const activeByKey = new Map();
    for (const a of currentAlerts) {
      if (!NOTIFY_TYPES.has(a.type)) continue;
      const key = extractIncidentKey(a.type, a.msg);
      activeByKey.set(key, a);
    }

    // 1. 새 사건 등록 · 기존 사건 업데이트
    for (const [key, alert] of activeByKey) {
      const inc = incidents[key];
      if (!inc) {
        // 신규 사건 시작
        incidents[key] = {
          type: alert.type,
          msg: alert.msg,
          startMs: nowMs,
          lastSeenMs: nowMs,
          resolvedMs: null,
          lastNotifyMs: 0,
          notifiedStart: false,
          notifiedResolved: false,
          consecutiveCount: 1,
        };
      } else if (inc.resolvedMs !== null && (nowMs - inc.resolvedMs) < this.blinkWindowMs) {
        // 10분 내 재등장 → 같은 사건 (깜빡임 내성)
        incidents[key] = {
          ...inc,
          msg: alert.msg,
          lastSeenMs: nowMs,
          resolvedMs: null,
          notifiedResolved: false,
          consecutiveCount: inc.consecutiveCount + 1,
        };
      } else if (inc.resolvedMs !== null) {
        // 오래된 사건 재발 → 새 사건
        incidents[key] = {
          type: alert.type,
          msg: alert.msg,
          startMs: nowMs,
          lastSeenMs: nowMs,
          resolvedMs: null,
          lastNotifyMs: 0,
          notifiedStart: false,
          notifiedResolved: false,
          consecutiveCount: 1,
        };
      } else {
        // 기존 활성 사건 → 카운트 증가·lastSeen 갱신
        incidents[key] = {
          ...inc,
          msg: alert.msg,
          lastSeenMs: nowMs,
          consecutiveCount: inc.consecutiveCount + 1,
        };
      }
    }

    // 2. 사라진 사건 → resolvedMs 세팅
    for (const [key, inc] of Object.entries(incidents)) {
      if (!activeByKey.has(key) && inc.resolvedMs === null) {
        incidents[key] = { ...inc, resolvedMs: nowMs };
      }
    }

    // 3. 알림 발송 판단 (락 소유자만)
    if (isOwner) {
      for (const [key, inc] of Object.entries(incidents)) {
        const { type, msg, startMs, resolvedMs, lastNotifyMs, notifiedStart, notifiedResolved, consecutiveCount } = inc;
        const rule = ALERT_RULES[type];
        if (!rule) continue;

        // CI 타입은 2회 연속 감지 후 인시던트 타이머 시작
        const activeDuration = resolvedMs === null ? (nowMs - startMs) : 0;
        const ciReady = !CI_TYPES.has(type) || consecutiveCount >= 2;

        if (resolvedMs === null) {
          // 활성 사건
          if (!notifiedStart && ciReady && activeDuration >= this.incidentDelayMs) {
            // 첫 알림 발송
            const detailPath = this._writeDetailFile(type, key, msg, startMs, nowMs, ctx.allJson, ctx.runnerLogLines);
            const elapsedMin = Math.round(activeDuration / 60000);
            const body = `${msg.slice(0, 80)} · ${elapsedMin}분째 · 임시: ${rule.temp.split('\n')[0].slice(0, 50)}`;
            this._send(rule.title, body, detailPath);
            incidents[key] = { ...inc, notifiedStart: true, lastNotifyMs: nowMs };
            sent.push({ key, type, resolved: false });
          } else if (notifiedStart && activeDuration > 0 && lastNotifyMs > 0
            && (nowMs - lastNotifyMs) >= this.renotifyIntervalMs) {
            // 60분 재알림
            const detailPath = this._writeDetailFile(type, key, msg, startMs, nowMs, ctx.allJson, ctx.runnerLogLines);
            const elapsedMin = Math.round(activeDuration / 60000);
            const body = `[재알림] ${msg.slice(0, 70)} · ${elapsedMin}분째`;
            this._send(rule.title, body, detailPath);
            incidents[key] = { ...inc, lastNotifyMs: nowMs };
            sent.push({ key, type, resolved: false });
          }
        } else {
          // 해결된 사건
          const resolvedAge = nowMs - resolvedMs;
          if (notifiedStart && !notifiedResolved && resolvedAge >= this.blinkWindowMs) {
            // 해결 알림 발송
            const detailPath = this._writeDetailFile(type, key, msg, startMs, resolvedMs, ctx.allJson, ctx.runnerLogLines);
            this._send(`${rule.title} 해결됨`, `${msg.slice(0, 100)} 해결됨`, detailPath);
            incidents[key] = { ...inc, notifiedResolved: true };
            sent.push({ key, type, resolved: true });
          }
          // 완전히 종결된 사건(해결 알림 보냄, 충분히 오래됨) 정리
          if (notifiedResolved && resolvedAge >= this.blinkWindowMs * 6) {
            delete incidents[key];
          }
        }
      }
    }

    state.incidents = incidents;
    this._saveState(state);
    return { sent };
  }
}
