// sim/core/shell/__tests__/end-path-suggest.test.mjs
// R4 R067 경로 종료 제안 조건 단위 테스트 (node:test).
// app.js 의 onUi 조건을 그대로 복제 — 앱 설정 없으면 제안 없음.
import { test } from 'node:test';
import assert from 'node:assert/strict';

// app.js onUi 조건 복제 (브라우저 의존 없음).
function checkEndSuggest(pendingEndSuggest, endPathReturnScreen, screenNow, stepsLength) {
  return (
    pendingEndSuggest &&
    endPathReturnScreen != null &&
    screenNow === endPathReturnScreen &&
    stepsLength > 1
  );
}

test('설정 없는 앱(endPathReturnScreen=null) — 종료 제안 없음', () => {
  assert.equal(checkEndSuggest(true, null, '1', 3), false);
});

test('설정 있는 앱 — 복귀 화면 일치 시 종료 제안', () => {
  assert.equal(checkEndSuggest(true, '1', '1', 3), true);
});

test('설정 있는 앱 — 복귀 화면 불일치 → 제안 없음', () => {
  assert.equal(checkEndSuggest(true, '1', '2', 3), false);
});

test('pendingEndSuggest=false — 제안 없음', () => {
  assert.equal(checkEndSuggest(false, '1', '1', 3), false);
});
