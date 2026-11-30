손님 화면 testID 추가 2개 · PR storeport#515 · 테스트 361/361 (새 빨강 0) · 명칭표 갱신 됨

## 추가된 testID

| testID | 요소 | 화면 | 파일 |
|---|---|---|---|
| `main-store-name` | 매장 이름 텍스트 (VariantA · VariantB 공용) | CD · 메인 화면 | `apps/customer-display/src/screens/MainScreen.tsx` |
| `earn-hint` | "Earn points on every purchase" 힌트 | CD · 주문 목록 화면 | `apps/customer-display/src/screens/OrderListScreen.tsx` |

## 처리 내역

- **storeport worktree**: `~/curiocity-live/M1-1130-AA` / 브랜치 `feat/M1-1130-AA-cd-testids`
- **PR**: https://github.com/CuriocityDevAi/storeport/pull/515 (동작 변경 없음)
- **relay cd.json**: `~/projects/curiocity-relay-wts/M1-1130-AA` / 브랜치 `feat/M1-1130-AA-cd-names`
  - `no_testid_list` 에서 커버된 항목 3개 제거 (OrderListScreen Earn points, MainScreen 매장이름, MainScreen 매장주소(현재 코드에 없는 요소))
  - `main-store-name`, `earn-hint` 항목 추가 · version 1.1

## 테스트

- vitest 단위 테스트: 361/361 pass, 새 빨강 0
  - `receipt-view.test.ts` 1 suite: 워크트리 패키지 경로 이슈 (pre-existing, 내 변경과 무관 — main storeport 기준 365/365 pass)
- 타입체크: main storeport 기준 `tsc --noEmit` 오류 0건

## no_testid_list 비고

- `MainScreen.tsx:151 매장주소` 항목: 현재 `MainScreen.tsx` 에 `storeAddress` 필드 없음 (StoreConfig에 없음). `ReceiptScreen`·`LeftPaymentPanel` 에는 이미 `receipt-store-address` / `mini-receipt-store-address` testID 존재 → 목록에서 제거.
