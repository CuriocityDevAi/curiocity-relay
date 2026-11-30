PR #325 APPROVE · testID 외 변경 0건 · 테스트 1314/1328 (새 빨강 0) · CI 진행(e2e 기존실패 6)

## 검토 내용

### diff (3파일 +4/-2 — testID 속성만)
- `app/(tabs)/sell.tsx:287` — `testID="product-list"` FlashList 추가
- `app/checkout/success/[orderId].tsx:329` — View에 `testID="checkout-success-screen"` 추가
- `components/cart/CartPanel.tsx:126` — `testID={\`cart-item-${item.id}\`}` 추가
- `components/cart/CartPanel.tsx:694` — `testID="cart-items"` FlashList 추가
- `SuccessReceiptAnim.tsx` diff 없음 — `payment-success`·`hand-over` 기존 존재 확인

### testID 명명
모두 kebab-case(현행 관례 일치). `cart-item-${item.id}` 는 DB ID 로 고유. 4개 ID 중복 없음.

### 테스트 (vitest run, ~/curiocity-live/M1-1130-W)
- 102 파일 통과 / 1파일 실패(m1-1127-m-receipt-lines-sync — 로컬 storeport 경로 없는 환경 한정)
- Tests 1314 passed / 5 failed — 새 빨강 0, 기존 5건과 동일

### CI 상태 (run #46390054794/799)
- assertions / flow-tests / lint / playwright / unit-tests / route — pass
- e2e · case 1 (실서버) — **fail** 6건 (`case1c`, `m1-1129-e-success-buttons`, `m3-1129-c-handover`, `sequential` 3)
  - 동일 케이스 M2-1130-G-rehearse run #46336760067 에서도 실패 → 이 PR 이전 기존 실패

### PR 코멘트
https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/325#issuecomment-7274444880
(자기 PR 승인 불가 GitHub 정책 — 코멘트로 APPROVE 판단 명기)

## 다음 허브가 알아야 할 것

- e2e case 1 (실서버) 6건 실패는 이 PR 이전부터 존재하는 기존 실패(`m1-1129-e-success-buttons`, `m3-1129-c-handover`, `sequential` R4 계열). 별도 수정 티켓 필요.
- `m1-1127-m-receipt-lines-sync` 5건은 로컬 storeport 미동기화 환경 한정 — CI unit-tests pass 기준이면 무시 가능.
- PR #325 는 화면·동작 변경 없이 testID 4개만 추가. 머지 블로커 없음.
- `SuccessReceiptAnim.tsx` 의 `payment-success`·`hand-over` 는 PR 설명 "기존" 표기대로 이미 존재 — 설계심에서 바로 사용 가능.
