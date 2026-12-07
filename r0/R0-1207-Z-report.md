R0-1207-Z · PR #216 · REQUEST_CHANGES · 실측 expected.json 생성 ✓ · 시안 일치 ✓ · ✕→말풍선 ✓ · 갱신·absent ✓ · 토큰 403 ✓ · CI ✗

## 리뷰 결과

### 🔴 차단 1 — charter A4 CI 실패 (신규 23건)

- main TOTAL:30 → PR TOTAL:53 → **+23 위반** · CI `charter` 잡 빨강
- 원인: `sim/core/shell/__tests__/approval-panel-rows.test.mjs` 와 `vlite-m0-1207-p.e2e.spec.mjs` 에 `'pos'`, `'meros-pos-cd'`, `'checkout-grand-total'`, `'qris-qr-svg'` 등 앱 고유 식별자 하드코딩
- PR 설명 "charter TOTAL: 53 (main 과 동일 · 신규 위반 0)" 는 오기재 (main=30, 신규 23건)
- 수정: 픽스처 앱 ID → `'dummy-app'`, testid → `'test-field-a'` 등 중립 더미로 교체

### 🔴 차단 2 — 포트 충돌 (serve-approval-token ↔ serve-proposals 모두 18099)

- 신규 `serve-approval-token.test.mjs` 와 기존 `serve-proposals.test.mjs` 가 모두 TEST_PORT=18099 사용
- `node --test sim/core/build/__tests__/*.test.mjs` 실행 시 proposals 테스트 2건 실패
- 수정: `serve-approval-token.test.mjs` 포트를 18100 으로 변경

### ✅ 통과 항목

| 항목 | 결과 |
|---|---|
| 단위 테스트 (파일별 개별 실행) 72건 | 72/72 ✓ |
| channel-expected: saveExpected · bumpExpected · v보관 · approvals.jsonl | 12/12 ✓ |
| serve-approval-token 7건 — 셸 밖 curl → 403, 올바른 토큰 → 200 | ✓ |
| dup-gate CI | PASS ✓ |
| D2 raw hex — bridge.js COLOR 상수 1벌, #FFD600 등 흩뿌리지 않음 | ✓ |
| payment_mode: 'sandbox' · db: 'dev-copy@ISO' | ✓ |
| paths/<id>/expected.json · v1 보관 · approvals.jsonl 1줄 | ✓ |
| ✕ → bubbleFromApprovalRow → jumpToStep + state.sel | ✓ |
| 말풍선 있으면 openApprovalPanel early return | ✓ |
| 전부 ✓ 전 최종 승인 disabled · 후 활성 | ✓ |
| absent-ask 렌더 · acceptAbsentAssertForBubble | ✓ |
| 패널 UI 스샷 (단계 묶음 · N중M · 비교 방식 쉬운 말 · 활성/비활성) | 시안 일치 ✓ |

## 세부

- worktree: `~/projects/curiocity-relay-wts/R0-1207-Z` (5f395ac9bb)
- 개별 단위 테스트 모두 통과: 7+4+5+6+6+4+8+12+4+11+5 = 72
- 포트 충돌 재현: `node --test sim/core/build/__tests__/*.test.mjs` → 14pass/2fail
- charter 재현: `bash scripts/sim-charter-check.sh --mode report` → TOTAL:53 (main:30, +23)
- 실측 스샷: `/tmp/m0-1207-p-shots/{1,2,3}-*.png` PR 저자 제공 · 시안 대조 일치
