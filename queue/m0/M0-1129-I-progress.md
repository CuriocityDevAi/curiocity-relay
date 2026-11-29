M0-1129-I progress — 2026-11-29 21:00 WIB

## 판정 (a) — #497 코드가 낸 진짜 실패

**운영 영향**: 결제 완료 후 손님 화면 좌측 1/3 mini-receipt 의 "Order #N" 줄이 표시되지 않음.
결제 흐름·금액·적립·영수증 나머지 항목(매장명·주소·소계·세금·합계·결제수단)은 정상 작동.
영수증 하단 order_custom_display_id("PIM26B042" 등)도 정상 표시.

## 원인

`packages/receipt-view-model/src/receipt-view.ts` M0-1129-H [REQ4]에서
`topOrderNumber` 반환 타입을 `string → string | null` 로 바꾸며 내부 ID 폴백을 제거함.
이때 `resolveReceiptView`의 `topOrderNumber` 계산 경로가
`snapshot.pos_order_num → snapshot.display_id → fallbackOrderNumber` 순서인데,

`apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx` 가
CDSnapshot → OrderSnapshot 변환 시 `display_id`·`pos_order_num` 를 전달하지 않아
모두 undefined → `topOrderNumber = null` → `mini-receipt-order-no` 렌더 중단.

CDSnapshot 에는 `display_id: 42`, `pos_order_num: 7` 이 있으나 `orderSnap` 생성 블록에
두 필드가 빠져 있었음.

## PR CI도 같은 실패

PR CI run 46241945109 에서도 동일 테스트가 실패(✘ cd-pos-sync-v2.spec.ts:153).
PR CI는 pos-integration DB 오류(다른 이유)로도 실패 → R0-1129-U 가 flaky로 판단해 APPROVE.

## 수정 계획

`LeftPaymentPanel.tsx` orderSnap 생성 시 `display_id: snapshot.display_id` ·
`pos_order_num: snapshot.pos_order_num` 2행 추가. 기대값 변경 없음 — 기존 테스트 그대로 통과.
수정 PR 준비 중.
