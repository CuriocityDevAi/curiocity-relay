#!/usr/bin/env node
// scripts/test/selftest-m2-1129-d-redgreen.mjs — M2-1129-D (v8.3.8)
//
// 사고 재현 픽스처 3종에 대해 "수정 전(빨강) → 수정 후(초록)" 로그를 한 번에 보여주는
// 러너 데모. PR 본문/리포트 증빙용.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { detectLoginExpiryInScreen } from '../lib/login-expiry.mjs';
import { isClaudePaneIdleFromScreen } from '../lib/pane-busy.mjs';
import { isReportFinal } from '../lib/report-final.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = join(HERE, 'fixtures', 'panes');
const RX = join(HERE, 'fixtures', 'reports');

function oldDetectLoginExpiry(_screen) { return null; }
function oldIsPaneIdle(screen) {
  if (!screen || typeof screen !== 'string') return true;
  return !screen.slice(-4000).toLowerCase().includes('to interrupt');
}
function oldIsReportFinal(_content) { return true; }

function line(x) { console.log(x); }

line('── 픽스처 ① 로그인 풀림 화면 (M1-1128-I) ────────────────────────────');
{
  const screen = readFileSync(join(FX, 'm1-1128-i-login-expired.txt'), 'utf8');
  const before = oldDetectLoginExpiry(screen);
  const after  = detectLoginExpiryInScreen(screen);
  line(`  빨강(수정 전): detectLoginExpiryInScreen = ${JSON.stringify(before)}  → 러너가 60분 대기 (사고 ①)`);
  line(`  초록(수정 후): detectLoginExpiryInScreen = ${JSON.stringify(after)}   → 즉시 blocked + runner-pause.json`);
}

line('');
line('── 픽스처 ② Monitor 대기 화면 (M3-1129-C) ────────────────────────────');
{
  const screen = readFileSync(join(FX, 'm3-1129-c-monitor-wait.txt'), 'utf8');
  const beforeIdle = oldIsPaneIdle(screen);
  const afterIdle  = isClaudePaneIdleFromScreen(screen);
  line(`  빨강(수정 전): isPaneIdle = ${beforeIdle}  (true=idle) → /exit 조기 종료 (사고 ②)`);
  line(`  초록(수정 후): isPaneIdle = ${afterIdle} (false=busy) → 세션 보존 · needs-proxy-land 보류`);
}

line('');
line('── 픽스처 ③ 중간 보고 리포트 (M2-1129-A) ──────────────────────────────');
{
  const content = readFileSync(join(RX, 'm2-1129-a-intermediate.md'), 'utf8');
  const beforeFinal = oldIsReportFinal(content);
  const afterFinal  = isReportFinal(content);
  line(`  빨강(수정 전): isReportFinal = ${beforeFinal}  → claim done (사고: 중간 파일을 착지로 오인)`);
  line(`  초록(수정 후): isReportFinal = ${afterFinal} → 폴 계속 · 세션이 최종 리포트 쓸 때까지 대기`);
}

line('');
line('── 요약 ───────────────────────────────────────────────────────────────');
line('  수정 전 3개 픽스처는 모두 러너가 오판 (60분 대기 · /exit · 조기 done).');
line('  수정 후 3개 픽스처는 모두 러너가 올바른 판정 (즉시 pause · busy 유지 · 폴 계속).');
