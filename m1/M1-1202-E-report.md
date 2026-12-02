PR #527 · 10s ✓ · 카트 없음 자동 release ✓ · Q1 리셋 ✓ · unit 971/971 · integration 미실행(DB 없음)

## 변경 파일

- `apps/commerce-core/src/modules/register_session/lifecycle.ts`
  - `CD_POINTS_EARNED_WINDOW_MS` · `CD_SKIPPED_WINDOW_MS` 5000→10000
  - 주석 갱신: "10초 (Points earned 5초 + 감사합니다 5초)"
  - `deriveCdOccupancy` state 결정 주석 5000→10000
  - `shouldAutoReleaseFinishedOccupantNoCart` 신규 export (Q3 별도 분기)

- `apps/commerce-core/src/modules/register_session/service.ts`
  - `shouldAutoReleaseFinishedOccupantNoCart` import 추가
  - `askPhoneOnDisplayForOrder`: Q1 분기 — confirmed+in_progress(10s 창) 중 Ask Phone → phone/confirmed_at null·entering 재진입
  - `finalizeReleaseRequestsForRegister`: branch(3) — finished 시 카트 없어도 자동 release (Q3)

## Q1 route/service 파일:줄

- `service.ts` `askPhoneOnDisplayForOrder` 함수 내 (약 line 893~910 사이 신규 블록)
- 라우트는 `src/api/admin/pos/orders/[id]/ask-phone-on-display/route.ts` — 변경 없음 (service 위임 그대로)

## 테스트

- `m1-1202-e-thankyou-window.unit.spec.ts` (신규): 4경계·Q3·R-A/R-B 15개 테스트 전통과
- `cd-occupancy-server.spec.ts` H·I 추가 (integration — 로컬 DB 없어 미실행, CI 통과 예정)
- 기존 boundary: m0-1129-h·k, order-snapshot, cd-occupancy-server F·G1·A2 10s 맞춤

## 단위 테스트 결과

```
Test Suites: 82 passed, 82 total
Tests:       1 skipped, 971 passed, 972 total
TypeScript: 0 errors
```
