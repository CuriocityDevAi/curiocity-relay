// scripts/__tests__/alert-notify.test.mjs  M2-1207-H
// AlertNotifier 단위 테스트

import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, describe } from 'node:test';
import {
  AlertNotifier,
  ALERT_RULES,
  NOTIFY_TYPES,
  INCIDENT_DELAY_MS,
  BLINK_WINDOW_MS,
  RENOTIFY_INTERVAL_MS,
  LOCK_TAKEOVER_MS,
} from '../watch/alert-notify.mjs';

const MIN = 60_000;

function tmpAlertDir() {
  const p = join(tmpdir(), `alert-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(p, { recursive: true });
  return p;
}

function makeNotifier(dir, nowMs) {
  let now = nowMs;
  const sent = [];
  const n = new AlertNotifier({
    alertsDir: dir,
    termNotifier: '/nonexistent-terminal-notifier',  // 발송 모킹 — 실제 호출 없음
    nowFn: () => now,
    incidentDelayMs: INCIDENT_DELAY_MS,
    blinkWindowMs: BLINK_WINDOW_MS,
    renotifyIntervalMs: RENOTIFY_INTERVAL_MS,
    lockTakeoverMs: LOCK_TAKEOVER_MS,
  });
  // _send 오버라이드 — 실제 osascript/terminal-notifier 없이 테스트
  n._send = (title, body, path) => {
    sent.push({ title, body, path, nowMs: now });
  };
  return { n, sent, setNow: (ms) => { now = ms; } };
}

const needsHumanAlert = { type: 'needs_human', msg: '러너 멈춤 · relay 사람 개입 필요' };
const gitConflictAlert = { type: 'git_conflict', msg: 'relay 충돌 · 파일: scripts/ci-watch-v2.mjs' };

describe('ALERT_RULES 완전성', () => {
  test('NOTIFY_TYPES 의 모든 타입이 ALERT_RULES 에 존재', () => {
    for (const t of NOTIFY_TYPES) {
      assert.ok(ALERT_RULES[t], `${t} 가 ALERT_RULES 에 없음`);
      assert.ok(ALERT_RULES[t].title, `${t}.title 없음`);
      assert.ok(ALERT_RULES[t].temp, `${t}.temp 없음`);
      assert.ok(ALERT_RULES[t].fix, `${t}.fix 없음`);
    }
  });

  test('임시방편/근본 해결 줄이 비어있지 않음', () => {
    for (const [type, rule] of Object.entries(ALERT_RULES)) {
      assert.ok(rule.temp.trim().length > 0, `${type}.temp 비어있음`);
      assert.ok(rule.fix.trim().length > 0, `${type}.fix 비어있음`);
    }
  });
});

describe('지속 시간 필터', () => {
  test('4분 지속 → 알림 0회', () => {
    const dir = tmpAlertDir();
    const t0 = 1_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    // 4분 동안 매 30초마다 tick
    for (let i = 0; i <= 8; i++) {
      setNow(t0 + i * 30_000);
      n.update([needsHumanAlert]);
    }
    assert.equal(sent.length, 0, `4분 내 알림 ${sent.length}회 — 0이어야 함`);
  });

  test('6분 지속 → 알림 1회', () => {
    const dir = tmpAlertDir();
    const t0 = 2_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    // 6분 동안 매 30초마다 tick
    for (let i = 0; i <= 12; i++) {
      setNow(t0 + i * 30_000);
      n.update([needsHumanAlert]);
    }
    assert.equal(sent.length, 1, `6분 후 알림 ${sent.length}회 — 1이어야 함`);
    assert.ok(!sent[0].title.includes('해결'), '첫 알림이 "해결됨" 이면 안 됨');
  });
});

describe('깜빡임 내성', () => {
  test('켜짐 30초/꺼짐 30초 20회 반복 → 알림 1회', () => {
    const dir = tmpAlertDir();
    const t0 = 3_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    for (let i = 0; i < 20; i++) {
      // 켜짐
      setNow(t0 + i * 60_000);
      n.update([needsHumanAlert]);
      // 꺼짐
      setNow(t0 + i * 60_000 + 30_000);
      n.update([]);
    }
    // 총 경과 20분 → 처음 등장 후 5분이면 알림 발송 조건 — 하지만 꺼졌다 켜지므로 같은 사건
    assert.equal(sent.length, 1, `깜빡임 20회 후 알림 ${sent.length}회 — 1이어야 함`);
  });
});

describe('해결됨 알림', () => {
  test('6분 지속 후 해결 → "해결됨" 알림 1회 (10분 대기 후)', () => {
    const dir = tmpAlertDir();
    const t0 = 4_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    // 6분 지속
    for (let i = 0; i <= 12; i++) {
      setNow(t0 + i * 30_000);
      n.update([needsHumanAlert]);
    }
    const afterStart = sent.length; // 1

    // 꺼짐
    setNow(t0 + 7 * MIN);
    n.update([]);

    // 9분 후(깜빡임 창 미만) → 해결 알림 없어야 함
    setNow(t0 + 7 * MIN + 9 * MIN);
    n.update([]);
    assert.equal(sent.length, afterStart, '9분 후 해결 알림 없어야 함');

    // 11분 후(깜빡임 창 초과) → 해결 알림 1회
    setNow(t0 + 7 * MIN + 11 * MIN);
    n.update([]);
    assert.equal(sent.length, afterStart + 1, `해결 알림이 1회이어야 함, 실제: ${sent.length - afterStart}`);
    assert.ok(sent[sent.length - 1].title.includes('해결'), '마지막 알림이 "해결됨" 이어야 함');
  });
});

describe('60분 재알림', () => {
  test('70분 지속 → 알림 2회 (5분 첫 알림 + 65분 재알림)', () => {
    const dir = tmpAlertDir();
    const t0 = 5_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    // 70분 동안 매 5분마다 tick
    for (let i = 0; i <= 14; i++) {
      setNow(t0 + i * 5 * MIN);
      n.update([needsHumanAlert]);
    }
    assert.equal(sent.length, 2, `70분 후 알림 ${sent.length}회 — 2이어야 함 (5분 + 65분)`);
  });
});

describe('락 — 창 2개(다른 프로세스)', () => {
  test('두 번째 Notifier 는 락 소유 불가 → 알림 발송 안 함', () => {
    const dir = tmpAlertDir();
    const t0 = 6_000_000;

    // 1번 창 → 락 획득 + 6분 경과
    const { n: n1, sent: sent1, setNow: setNow1 } = makeNotifier(dir, t0);
    for (let i = 0; i <= 12; i++) {
      setNow1(t0 + i * 30_000);
      n1.update([needsHumanAlert]);
    }
    assert.equal(sent1.length, 1, '첫 번째 창 알림 1회 필요');

    // 2번 창 — 같은 디렉터리, 다른 pid(모의) — 락 파일 pid 를 현재 프로세스와 다른 살아있는 pid 로 위조
    // 실제로는 별도 프로세스지만, 테스트에서는 _tryAcquireLock 을 오버라이드
    const { n: n2, sent: sent2, setNow: setNow2 } = makeNotifier(dir, t0 + 7 * MIN);
    n2._tryAcquireLock = () => false; // 항상 락 실패

    setNow2(t0 + 7 * MIN);
    n2.update([needsHumanAlert]);
    assert.equal(sent2.length, 0, '두 번째 창은 알림 발송 안 함');
  });
});

describe('상세 파일', () => {
  test('알림 발송 시 상세 .md 파일 생성 · 임시방편/근본 해결 줄 존재', () => {
    const dir = tmpAlertDir();
    const t0 = 7_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    for (let i = 0; i <= 11; i++) {
      setNow(t0 + i * 30_000);
      n.update([needsHumanAlert], {
        allJson: { git_state: { needs_human: true, conflicted: [], ahead: 0 } },
        runnerLogLines: ['log line 1', 'log line 2'],
      });
    }
    assert.equal(sent.length, 1, '알림 1회 필요');
    const { path } = sent[0];
    assert.ok(path, '상세 파일 경로 없음');
    assert.ok(existsSync(path), `상세 파일 없음: ${path}`);

    const content = readFileSync(path, 'utf8');
    assert.ok(content.includes('임시방편:'), '상세 파일에 "임시방편:" 없음');
    assert.ok(content.includes('근본 해결:'), '상세 파일에 "근본 해결:" 없음');
    assert.ok(content.includes('언제부터:'), '상세 파일에 "언제부터:" 없음');
  });
});

describe('CI 타입 — 2회 연속 감지 후 타이머 시작', () => {
  test('1회만 감지 후 5분 경과해도 알림 없음 (consecutiveCount < 2)', () => {
    const dir = tmpAlertDir();
    const t0 = 8_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);
    const ciAlert = { type: 'main_ci_failure', msg: 'storeport main CI 실패 · abc1234 · 5분 전' };

    // 1회만 감지
    setNow(t0);
    n.update([ciAlert]);
    // 6분 후 사라짐
    setNow(t0 + 6 * MIN);
    n.update([]);
    assert.equal(sent.length, 0, 'CI 1회 감지 → 알림 0이어야 함');
  });

  test('2회 연속 감지 후 5분 경과 → 알림 1회', () => {
    const dir = tmpAlertDir();
    const t0 = 9_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);
    const ciAlert = { type: 'main_ci_failure', msg: 'storeport main CI 실패 · abc1234 · 5분 전' };

    // 2회 연속 감지 후 6분 지속
    for (let i = 0; i <= 12; i++) {
      setNow(t0 + i * 30_000);
      n.update([ciAlert]);
    }
    assert.equal(sent.length, 1, 'CI 2회+ 연속 6분 → 알림 1이어야 함');
  });
});

describe('needs_human / git_conflict 별도 타입 처리', () => {
  test('두 타입 동시 활성 → 각각 독립 인시던트', () => {
    const dir = tmpAlertDir();
    const t0 = 10_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    // 6분 동안 두 타입 동시 활성
    for (let i = 0; i <= 12; i++) {
      setNow(t0 + i * 30_000);
      n.update([needsHumanAlert, gitConflictAlert]);
    }
    assert.equal(sent.length, 2, '두 타입 각각 알림 1회씩 → 총 2회');
  });
});

describe('hub_question 타입', () => {
  test('hub_question 알림 발송', () => {
    const dir = tmpAlertDir();
    const t0 = 11_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);
    const hubAlert = { type: 'hub_question', msg: '허브 결정 대기 · m2 · M2-1207-X' };

    for (let i = 0; i <= 12; i++) {
      setNow(t0 + i * 30_000);
      n.update([hubAlert]);
    }
    assert.equal(sent.length, 1, 'hub_question 6분 → 알림 1회');
    assert.ok(sent[0].title.includes('허브'), '타이틀에 "허브" 포함 필요');
  });
});

describe('terminal-notifier 인자 로그', () => {
  test('_send 가 title · body · path 를 올바르게 받음', () => {
    const dir = tmpAlertDir();
    const t0 = 12_000_000;
    const { n, sent, setNow } = makeNotifier(dir, t0);

    for (let i = 0; i <= 12; i++) {
      setNow(t0 + i * 30_000);
      n.update([needsHumanAlert]);
    }
    assert.equal(sent.length, 1);
    const s = sent[0];
    assert.ok(s.title.length > 0, 'title 비어있음');
    assert.ok(s.body.length > 0, 'body 비어있음');
    assert.ok(s.path && s.path.endsWith('.md'), 'path 가 .md 파일이어야 함');
  });
});
