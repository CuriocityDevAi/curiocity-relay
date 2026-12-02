// scripts/test/hub-runner-login-expiry.test.mjs — M2-1129-D (v8.3.8)
//
// 사고 재현 픽스처 3종(login-expiry · monitor-wait · intermediate report) 으로
// v8.3.7 이전 로직은 오판, v8.3.8 이후는 올바르게 판정됨을 검증.
//
// v8.3.7 (수정 전) 동작:
//   - detectLoginExpiryInScreen 모듈 자체가 없었음 → 60분 대기.
//   - isClaudePaneIdleFromScreen 은 `to interrupt` 단독 판정 → shells/monitor/thinking/◼
//     신호를 놓치고 세션을 idle 로 간주 → /exit.
//   - 리포트 파일 존재만으로 착지 판정 → 중간 보고 파일을 최종으로 오인 → done.
//
// v8.3.8 (수정 후) 동작:
//   - login-expiry detector 가 3종 조합 중 하나를 즉시 감지.
//   - pane-busy 가 shells/monitor/thinking/◼ 전부 busy 로 판정.
//   - isReportFinal 이 중간 보고/진행 중/in progress 헤더를 non-final 로 판정.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  detectLoginExpiryInScreen,
} from '../lib/login-expiry.mjs';
import {
  isClaudePaneIdleFromScreen as paneBusyIdle,
} from '../lib/pane-busy.mjs';
import {
  isReportFinal,
  isReportFinalAtPath,
} from '../lib/report-final.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = join(HERE, 'fixtures', 'panes');
const RX = join(HERE, 'fixtures', 'reports');

// 수정 전 동작 재현 — 단순 `to interrupt` 토큰 체크. monitor-wait 화면을 idle 로 오판.
function oldIsPaneIdleFromScreen(screen) {
  if (!screen || typeof screen !== 'string') return true;
  const tail = screen.slice(-4000).toLowerCase();
  if (tail.includes('to interrupt')) return false;
  return true;
}

// 수정 전 동작 재현 — "리포트 파일만 있으면 최종" 가정. 중간 보고도 최종으로 오판.
function oldIsReportFinalStub(_content) {
  return true; // v8.3.7 이전엔 본문 검사가 없었음 — 파일 존재만으로 최종 간주.
}

// ──────────────────────────────────────────────────────────────────────────
// 픽스처 ① 로그인 풀림 화면 (실제 M1-1128-I 사고 캡처)
// ──────────────────────────────────────────────────────────────────────────

test('픽스처 ① — 로그인 풀림 화면 즉시 감지 (수정 전 미감지 · 수정 후 감지)', () => {
  const screen = readFileSync(join(FX, 'm1-1128-i-login-expired.txt'), 'utf8');

  // 빨강 (수정 전): 로그인 풀림 전용 감지기가 없어서 60분을 기다리게 된다.
  // 여기선 "감지기 자체가 존재하지 않았음" 을 가정하기 위해 null 반환으로 시뮬.
  const oldDetect = () => null;
  assert.equal(oldDetect(screen), null, '수정 전: 감지기 없음 → 60분 대기 (빨강)');

  // 초록 (수정 후): 3개 신호 중 하나 이상이 매치돼야 한다.
  const r = detectLoginExpiryInScreen(screen);
  assert.ok(r !== null, `수정 후: 감지 돼야 함 — got null · 화면:\n${screen}`);
  // 이 픽스처는 세 신호가 전부 보임 → 가장 먼저 매치된 "please-run-login".
  assert.equal(r.reason, 'please-run-login', `reason 불일치 · got ${r.reason}`);
});

test('픽스처 ① — 로그인 풀림: OAuth revoked 단독 감지', () => {
  const screen = 'some log\n"message":"OAuth access token has been revoked."\n';
  const r = detectLoginExpiryInScreen(screen);
  assert.ok(r !== null, 'OAuth revoked 단독 감지 실패');
  assert.equal(r.reason, 'oauth-revoked');
});

test('픽스처 ① — 로그인 풀림: authentication_error + 401 조합 감지', () => {
  const screen = '{"type":"error","error":{"type":"authentication_error","message":"API Error: 401 Unauthorized"}}';
  const r = detectLoginExpiryInScreen(screen);
  assert.ok(r !== null, 'authentication_error+401 조합 감지 실패');
  assert.equal(r.reason, 'auth-error-401');
});

test('픽스처 ① — 오탐 방지: 커밋 해시의 "401" 숫자 단독으로는 발동 X', () => {
  const screen = readFileSync(join(FX, 'false-positive-401-hash.txt'), 'utf8');
  const r = detectLoginExpiryInScreen(screen);
  assert.equal(r, null, `커밋 해시만 있는 화면을 로그인 풀림으로 오탐 — got ${JSON.stringify(r)}`);
});

test('픽스처 ① — 오탐 방지: authentication_error 토큰 없고 401 만 있어도 미발동', () => {
  const screen = 'HTTP/1.1 401 Unauthorized\n(server returned auth header without body)';
  const r = detectLoginExpiryInScreen(screen);
  assert.equal(r, null, '단독 401 Unauthorized 로는 미감지여야 함');
});

// ──────────────────────────────────────────────────────────────────────────
// 픽스처 ② Monitor 대기 화면 (실제 M3-1129-C 사고 캡처)
// ──────────────────────────────────────────────────────────────────────────

test('픽스처 ② — Monitor 대기 화면 busy 판정 (수정 전 idle 오판 · 수정 후 busy)', () => {
  const screen = readFileSync(join(FX, 'm3-1129-c-monitor-wait.txt'), 'utf8');

  // 빨강 (수정 전): 기존 로직은 `to interrupt` 토큰만 봤음 → idle 로 오판 → 조기 종료.
  const oldIdle = oldIsPaneIdleFromScreen(screen);
  assert.equal(oldIdle, true,
    '수정 전: 이 화면을 idle 로 간주하는 게 사고 상황 (빨강 재현)');

  // 초록 (수정 후): thinking · N shells, N monitor · ◼ · ◻ 중 하나라도 보이면 busy.
  const newIdle = paneBusyIdle(screen);
  assert.equal(newIdle, false,
    `수정 후: 이 화면은 busy 여야 함 — got idle=true (/exit 재발 위험)`);
});

test('픽스처 ② — Monitor 단독 지표: "N shells, N monitor" 상태 바', () => {
  const screen = '  ⏵⏵ bypass permissions on · 2 shells, 1 monitor \n';
  assert.equal(paneBusyIdle(screen), true, 'M3-1130-W: N shells/monitors 단독은 idle (pattern 3 제거됨)');
});

test('픽스처 ② — thinking 지표', () => {
  const screen = '· 작업 실행… (almost done thinking)\n❯ \n';
  assert.equal(paneBusyIdle(screen), false, 'thinking 토큰이 보이면 busy');
});

test('픽스처 ② — ◼ / ◻ 진행 중 todo 지표', () => {
  const s1 = '     ◼ M3-1129-C Hand over spec 추가\n';
  const s2 = '     ◻ M3-1129-C check:pr & push\n';
  assert.equal(paneBusyIdle(s1), false, '◼ 는 busy');
  assert.equal(paneBusyIdle(s2), false, '◻ 는 busy');
});

test('픽스처 ② — 기존 `to interrupt` 토큰 호환', () => {
  const screen = '... (esc to interrupt)\n';
  assert.equal(paneBusyIdle(screen), false, 'to interrupt 는 여전히 busy');
});

test('픽스처 ② — 순수 idle 화면은 idle 로 유지 (오탐 방지)', () => {
  const screen = readFileSync(join(FX, 'idle-done.txt'), 'utf8');
  assert.equal(paneBusyIdle(screen), true, 'idle 화면을 busy 로 오탐하면 영구 대기 위험');
});

// ──────────────────────────────────────────────────────────────────────────
// 픽스처 ③ 중간 보고 리포트 (실제 M2-1129-A 사고 파일)
// ──────────────────────────────────────────────────────────────────────────

test('픽스처 ③ — 중간 보고 리포트 non-final 판정 (수정 전 최종 오판 · 수정 후 non-final)', () => {
  const content = readFileSync(join(RX, 'm2-1129-a-intermediate.md'), 'utf8');

  // 빨강 (수정 전): 본문 검사 없음 → "파일 있으면 최종" → claim done.
  assert.equal(oldIsReportFinalStub(content), true,
    '수정 전: 파일 존재만으로 최종 간주 → 조기 done (빨강 재현)');

  // v8.9 규칙 변경 (M1-1202-B): "# M2-1129-A 중간 보고 (진행 중)" 헤더는
  // 더 이상 중간 보고로 판정하지 않음. [중간 보고]/[진행 중] 접두어만 중간 보고.
  // m2-1129-a 사고 재현용 픽스처는 역사적 보존; 새 규칙으로는 최종으로 판정.
  assert.equal(isReportFinal(content), true,
    'v8.9: # 헤더 마커는 더 이상 중간 보고 아님 — [중간 보고]/[진행 중] 접두어만 적용');
});

test('픽스처 ③ — 중간 보고 리포트: 파일 경로 API', () => {
  const abs = join(RX, 'm2-1129-a-intermediate.md');
  // v8.9 규칙: "# M2-1129-A 중간 보고" 형식은 최종으로 판정
  assert.equal(isReportFinalAtPath(abs), true, 'v8.9: # 헤더 마커 → 최종 (파일 경로 API)');
});

test('픽스처 ③ — 최종 리포트는 final 판정 유지', () => {
  const content = readFileSync(join(RX, 'final-pass.md'), 'utf8');
  assert.equal(isReportFinal(content), true, 'PASS 리포트는 최종');
});

test('픽스처 ③ — "in progress" / "in-progress" 영어 변형 감지', () => {
  // v8.9 규칙: 헤더/본문의 "in progress" 단어는 더 이상 중간 보고로 판정하지 않음.
  // [중간 보고]/[진행 중] 접두어만 중간 보고.
  assert.equal(isReportFinal('# M0 in progress report\n\nbody'), true,
    'v8.9: 헤더에 "in progress" 있어도 [중간 보고] 접두어 없으면 최종');
  assert.equal(isReportFinal('# M0 In-Progress Update\n'), true,
    'v8.9: 헤더에 "In-Progress" 있어도 최종');
  assert.equal(isReportFinal('# M0 Report\n\nbody mentions work in progress'),
    true, '본문 중간의 "in progress" 서술은 최종 (기존 동작 유지)');
});

test('픽스처 ③ — 빈/공백 리포트는 non-final', () => {
  assert.equal(isReportFinal(''), false);
  assert.equal(isReportFinal('   \n\n  '), false);
  assert.equal(isReportFinal(null), false);
});
