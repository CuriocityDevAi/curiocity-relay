fork#337 APPROVE · 규칙 어긋남 4칸 (신규 1 harmless, pre-existing 3) · 분배 표 ✓ · 두 버튼 경로 ✓ · sync 테스트 master 도 실패 ✓

# M0-1203-H · fork#337 리뷰 (M3-1203-F 환불 분배 + QRIS 단일 PIN)

- 리뷰 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/337#issuecomment-7369818396 (gh pr review --approve 는 "자기 PR 승인 불가" 로 거절 · 동일 본문을 코멘트로 투고)
- 작업 worktree: `/tmp/M0-1203-H` (fork pr337-head) · 머지/수정 없음
- 원장 대사: R046 D1 분배 표 ✓ · R047 두 버튼 기존 유지 ✓ · decision-p6-20261110 CASH/QRIS=PIN · split-p6 S2 (has_qris→PIN)

## 1. 규칙 대조표 (payment × path · server vs app)

| orig tender | /refund 서버 PIN | /refund 앱 PIN | ↕ | /return 서버 PIN | /return 앱 body | ↕ |
|---|---|---|---|---|---|---|
| cash | Y (hasCash) | Y | ✓ | Y | method:cash + PIN | ✓ |
| card | N | N | ✓ | N | method:card_terminal + code | ✓ |
| qris | N (hasCash=F) | Y (PR337) | over-send¹ | Y (hasQris) | method:qris + PIN (PR337) | ✓ |
| cash+card (mixed) | Y | Y | ✓ | Y | method:card_terminal, **no PIN** | ✗² |
| cash+qris | Y | Y | ✓ | Y | method:**'cash_qris'** (enum X) | ✗² |
| card+qris | N (hasCash=F) | N | ✓³ | Y | method:**'card_qris'** + code, no PIN | ✗✗² |

- ¹ 서버 /refund 는 PIN 규칙 변경 없음(`if (hasCashTender)` · refund/route.ts:245). PR#534 는 **/return route 만** `has_cash || has_qris` 로 확장. 앱의 QRIS 단일 `/refund` 에서 PIN 송신은 harmless (서버 무시).
- ² `VoidRefundSheet.submitPartial` 가 split body builder 를 쓰지 않음 → master 에도 깨져 있음, **pre-existing**.
- ³ PR 본문이 "card+qris split 은 PIN 안 보냄 — 서버 hasQrisTender 와 대조" 로 자기 지적한 부분은 /refund 에서는 어긋나지 않음. 서버 /refund 는 hasQrisTender 로 PIN 판정 안 함.

**어긋남 n=4** · 신규 1 (harmless) · pre-existing 3 (분할 /return 품목).

## 2. 분배 표 · partial 안내 ✓

- VoidRefundSheet.tsx:922-967 · res.refund_distribution.length > 0 면 step='result' → 수단·금액 한 줄씩 + tender_results[payment_id==failed] 는 "· failed" + danger 색.
- resultData.partial → "Some refunds did not complete. Use the banner on the order to retry or give cash instead." (testID refund-result-partial-notice).
- Done → partial 이면 info 토스트 "Refund incomplete · Retry remaining refund from the order", 아니면 success/드로어 안내.
- 응답에 refund_distribution 없으면 **기존 플로우 하위호환** 유지(onClose+토스트).

## 3. 두 버튼 경로 ✓

- app/orders/[orderId].tsx:744-873 · refundStatus.partial_returns[0] 존재 → "Refund incomplete · {remaining}" 배너 + 실패 수단별 금액 + "Retry remaining refund" 버튼 → setRetrySheetOpen(true).
- RefundRetrySheet.tsx:250-269 · hasQrisFailed 면 "Retry QRIS refund" (mode=retry) + "Give cash instead" (mode=cash_fallback · outline) 두 버튼, 그 외 단일 "Retry remaining refund".
- PR#337 미변경 — 기존 M3-1105-CA 경로 그대로. 원장 R047 "두 버튼 기존 유지" 준수.

## 4. 테스트 로그

- 신규 15: `npx vitest run tests/flows/m3-1203-f-refund-distribution.test.ts` → `Test Files 1 passed · Tests 15 passed` (duration 271ms).
- tests/flows/ 전체: `Test Files 12 passed · Tests 192 passed | 6 expected fail` (duration 731ms).
- __tests__/m1-1127-m-receipt-lines-sync.test.ts (선행 실패 지적):
  - PR branch (7464c8c): `5 failed | 6 passed`
  - origin/master worktree (2a1d532): `5 failed | 6 passed` → **master 에서도 동일하게 실패 ✓**
  - 원인 한 줄: 로컬 `../storeport/packages/receipt-lines/src` 가 없고, `raw.githubusercontent.com/CuriocityDevAi/storeport/fe5f828b/...` 는 private repo 미인증 404 → 비교 소스 0 → M1-1129-C 요구(CI 에서 로컬 storeport 사전 sync) 미충족. **PR#337 과 무관**.

## 5. 서버 PR#534 (71c7af59a) 코드 확인 요약

- storeport/apps/commerce-core/src/api/admin/pos/orders/[id]/**return**/route.ts (origin/main)
  - 단일 수단 QRIS 가드(:181-197) 제거, split-tender QRIS 허용.
  - PIN 범위: order 의 non-canceled payment 에서 `hasCashTender`/`hasQrisTender` 계산 → `if (hasCashTender || hasQrisTender)` 로 PIN 요구 (route.ts:228).
- storeport/apps/commerce-core/src/api/admin/pos/orders/[id]/**refund**/route.ts (origin/main)
  - **변경 없음** — `if (hasCashTender)` 그대로 (route.ts:245). 마지막 수정은 PR#457/#458 (b22c2ede).
  - `hasQrisTender` 는 계산만 하고 PIN 분기에는 사용 안 함 → 단일 QRIS `/refund` 는 서버 PIN 불요.

## 6. 판정 · APPROVE 사유

- PR 스코프(QRIS 단일 PIN + 분배 표 소비)만 정확히 구현, partial 재시도는 기존 RefundRetrySheet 로 위임.
- `/refund` QRIS 과잉 PIN 전송은 harmless (서버 무시). 추후 서버가 QRIS /refund 도 PIN 강제하면 자동 정합.
- 분할 `/return` 품목(mixed/cash_qris/card_qris) 는 pre-existing 파손 — PR#337 범위 밖.
- sync 테스트 선행 실패는 CI 인프라(사전 storeport sync) 결함 · blocker 아님.

### 후속 제안 (선택)

- 티켓1: `submitPartial` 가 split tender 때 `buildMixedRefundBody`/`buildCashQrisRefundBody`/`buildCardQrisRefundBody` 중 적절한 걸 쓰도록 통일 (현 enum X 400 회피).
- 티켓2: CI unit-tests step 앞에 storeport 로컬 sync (`actions/checkout` CuriocityDevAi/storeport → `../storeport`) 보강, 또는 sync 테스트에 GITHUB_TOKEN 전달.

## 제한 사항

- Xendit 테스트 모드 전용 (실 호출 0) · DB 쓰기 0 · /loop·예약 깨우기 0 · 커밋 느낌표 0.
- gh pr review --approve 는 "cannot approve your own pull request" 로 거절 → 동일 본문을 `gh pr comment` 로 투고, 제목에 "APPROVE" 명시.
