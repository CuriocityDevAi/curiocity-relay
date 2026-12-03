# M2-1203-AB 리포트

**#538 REQUEST_CHANGES · Kyu 버튼 경로 일치 N · 설계심 실측 ✗ · CI ❌(false-positive)**

---

## 1. 경로 추적 — 불일치

| 앱 | 파일:줄 | fulfill API | request-cd-release |
|---|---|---|---|
| storeport anchor (PR #538 대상) | `apps/anchor/.../fulfillment-dialog/hooks.ts:124` | `sdk.admin.order.createFulfillment` → `POST /admin/orders/:id/fulfillments` | PR #538 이 추가 |
| fork 앱 (설계심 Kyu) | `app/checkout/success/[orderId].tsx:198` | `useFulfillOrder` → `POST /admin/pos/orders/:id/fulfill` | M1-1129-H (2026-11-29) 에서 이미 추가 · line 203-205 |

Kyu 의 Hand over 버튼(`SuccessReceiptAnim` testID=`hand-over`)은 `fulfillment-dialog/hooks.ts` 를 타지 않음. PR #538 의 fix 경로 미통과.

## 2. fork 앱 현황

`app/checkout/success/[orderId].tsx:203-205` 에 M1-1129-H(2026-11-29) 에서 이미 `requestCdRelease.mutate(orderId)` 추가됨. R029(2026-12-02)는 그 이후 보고 → 프로덕션 EAS 빌드 미반영 or 다른 원인 가능성.

## 3. CI

- `feature-map-check` ❌: false-positive. PR 브랜치가 `2c6b08e`(2026-11-28) 분기 → `main` 의 후속 커밋(`sim-clock/route.ts` #521 · `docs/ops/ruleset-main-ci-green.md` #505) 이 diff 에 혼입. PR 리베이스로 해소.
- `heavy-mac-cd` ✅ · `heavy-mac-pos` ✅

## 4. 실측

환경 미확보(포트·백엔드 자격증명 없음) → 설계심 실기 미검증 (✗).

## 5. PR 코멘트

COMMENT 제출 완료 (동일 계정이라 REQUEST_CHANGES API 차단 → COMMENT 로 판정 명시).

## 필요 액션

1. **PR 범위 명시**: R029 가 anchor 앱 테스트에서 발견됐는지 확인. anchor 한정이면 "anchor 한정 fix" 를 추가하면 됨.
2. **fork 미작동 원인 추적**: R029 가 fork 실기 보고였다면 M1-1129-H 미반영 여부 확인.
3. **main 리베이스 후 CI 재확인**.
