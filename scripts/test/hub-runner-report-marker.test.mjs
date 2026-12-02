// scripts/test/hub-runner-report-marker.test.mjs — M1-1202-B
//
// 중간 보고 판정 규칙 v8.9: 첫 줄이 [중간 보고] 또는 [진행 중] 으로 시작할 때만 보류.
// 테스트 (a): 첫 줄 [중간 보고] → 보류
// 테스트 (b): 본문/헤더에 "진행 중" 포함한 최종 리포트(M0-1202-A 첫 줄) → 수거
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isReportFinal, isReportFinalAtPath } from '../lib/report-final.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = join(HERE, 'fixtures', 'reports');

// ─── (a) 첫 줄 [중간 보고] ───────────────────────────────────────────────

test('a1: 첫 줄 [중간 보고] → 중간 보고 (false)', () => {
  const content = '[중간 보고] ci-watch 작업 중 — PR 미완\n\n## 진행 상황\n- 테스트 실행 중\n';
  assert.equal(isReportFinal(content), false,
    '첫 줄이 [중간 보고]로 시작하면 중간 보고여야 함');
});

test('a2: 첫 줄 [진행 중] → 중간 보고 (false)', () => {
  const content = '[진행 중] M1-1202-B 작업 중\n';
  assert.equal(isReportFinal(content), false,
    '첫 줄이 [진행 중]으로 시작하면 중간 보고여야 함');
});

test('a3: 첫 줄 [중간 보고] 픽스처 파일 → false', () => {
  assert.equal(isReportFinalAtPath(join(FX, 'm1-1202-b-intermediate.md')), false,
    '[중간 보고] 픽스처는 중간 보고여야 함');
});

// ─── (b) 본문/헤더에 "진행 중" 포함 — 최종 리포트 (M0-1202-A 사고 재현) ─

test('b1: 헤더에 "진행 중" 있지만 첫 줄은 정상 요약 → 최종 (true)', () => {
  // M0-1202-A 사고: 최종 리포트 헤더에 ci-watch "진행 중 구역" 설명이 있었음
  // 구버전(v8.8): 헤더 마커 스캔으로 false 반환 — 5분 이상 수거 보류 (버그)
  // 신버전(v8.9): 첫 줄이 [중간 보고]/[진행 중]으로 시작하지 않으므로 true
  const content = [
    '계획서 abc123 · 칸 17 중 자동 11 · 진행칸 거짓 원인 = sources-local.mjs · 라운드 7',
    '',
    '## ci-watch 진행 중 구역 거짓 원인 분석',
    '',
    '- 원인: scanR0Reviews 첫10줄 정규식만으로 target 추출 · R0-* 미필터',
  ].join('\n');
  assert.equal(isReportFinal(content), true,
    '헤더에 "진행 중"이 있어도 첫 줄이 정상이면 최종이어야 함 (v8.8 버그 수정)');
});

test('b2: 첫 줄에 "진행 중" 단어 포함하지만 접두어 아님 → 최종 (true)', () => {
  // ci-watch 진행 중 구역 버그를 수정한 PR 요약 첫 줄
  const content = 'PR #117 · ci-watch.mjs 진행 중 구역 버그 수정 · 테스트 5/5 · 기존 러너 테스트 7/7\n';
  assert.equal(isReportFinal(content), true,
    '첫 줄에 "진행 중"이 있어도 [진행 중] 접두어가 아니면 최종이어야 함');
});

test('b3: M0-1202-A 첫 줄 그대로 픽스처 파일 → 최종 (true)', () => {
  // 픽스처: M0-1202-A 첫 줄 + "## ci-watch 진행 중 구역..." 헤더 포함
  assert.equal(isReportFinalAtPath(join(FX, 'm1-1202-b-final-inline.md')), true,
    'M0-1202-A 형식 픽스처는 최종 리포트여야 함 (헤더에 "진행 중" 있어도 수거)');
});

// ─── 경계값 ──────────────────────────────────────────────────────────────

test('경계: 빈 내용 → false', () => {
  assert.equal(isReportFinal(''), false);
  assert.equal(isReportFinal('   \n  '), false);
});

test('경계: [중간 보고] 뒤 공백 없이 → 중간 보고 (false)', () => {
  assert.equal(isReportFinal('[중간 보고]작업 중'), false);
});

test('경계: 첫 줄 앞 빈줄들 → 첫 비어 있지 않은 줄 기준', () => {
  const content = '\n\n[진행 중] 작업 중\n';
  assert.equal(isReportFinal(content), false,
    '첫 비어 있지 않은 줄이 [진행 중]이면 중간 보고');
});

test('경계: 기존 m2-1129-a 픽스처(# M2-1129-A 중간 보고 형식) → 이제 최종으로 판정', () => {
  // v8.9 규칙 변경: "# 헤더에 중간 보고" 형식은 더 이상 중간 보고가 아님.
  // 중간 보고를 쓰려면 반드시 첫 줄을 [중간 보고] 또는 [진행 중] 으로 시작해야 함.
  assert.equal(isReportFinalAtPath(join(FX, 'm2-1129-a-intermediate.md')), true,
    'v8.9: # 헤더 마커는 더 이상 중간 보고로 판정하지 않음 (규칙 협소화)');
});
