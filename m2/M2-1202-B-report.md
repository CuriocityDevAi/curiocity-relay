PR #526 · metadata 기록 ✓ · 거절 경보 ✓ · 기존 QRIS 스펙 3/3 · 신규 단언 5/5 · 유닛 11 passed

## 작업 요약

### 변경 파일 (3개)

1. `apps/commerce-core/src/api/admin/pos/orders/[id]/qris-cancel/route.ts`
   - `metadata` 필드를 order 쿼리에 추가
   - `PendingEntry` 타입 신설 (`amount` 포함)
   - `logger.error` QRIS_CANCEL_REJECTED 추가 (catch 블록)
   - 취소 루프 완료 후 `order.metadata.qris_cancellations[]` append (non-fatal)

2. `apps/commerce-core/src/workflows/pos-void/steps.ts`
   - `QrisCancellation` 타입에 `amount?: number | null` 추가
   - `doCancelQrisSessions` 시그니처에 `order_id?` 추가 (하위 호환)
   - 안전한 logger 해석 (`typeof .error === 'function'` 가드)
   - catch 블록: `console.warn` → `logger?.error` QRIS_CANCEL_REJECTED
   - 취소 완료 후: `order_payment_collection` 링크로 order_id 자동 발견 → metadata 갱신 (non-fatal)

3. `apps/commerce-core/integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts`
   - `xenditCancelMockStatus` 플래그 추가
   - `fetchOrderMetadata` 헬퍼 추가
   - 기존 성공 테스트에 (d) metadata 단언 추가 (pr_id·xendit_status·amount·canceled_at)
   - 신규: `deletePaymentSession` spy 거절 시뮬레이션 → xendit_status="error" + 응답 계약 불변
   - pos-void 테스트에 metadata 단언 추가

### 설계 메모 — Xendit 500과 provider 흡수

Xendit QRIS provider의 `cancelPayment`는 모든 Xendit 오류를 멱등으로 흡수한다. Xendit 500만으로는 route catch 블록이 트리거되지 않는다. `QRIS_CANCEL_REJECTED` 경보는 payment module 자체가 throw하는 경로에서 발생한다. 테스트는 `jest.spyOn(paymentModule, 'deletePaymentSession').mockRejectedValueOnce(...)` 로 직접 시뮬레이션.

### Admin metadata 가시성

Admin UI 에서 안 보임 · 조회 경로 = `curl .../admin/orders/<id> | jq .order.metadata.qris_cancellations` (8093 포트 사용 금지 조건으로 UI 미실기)

## 테스트 결과

통합 테스트 (종료 코드 0):
```
PASS  integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts (11.773 s)
  ✓ qris-cancel · (a)(b)(c) 성공 취소 (956 ms)
  ✓ qris-cancel · 2회 멱등 (865 ms)
  ✓ qris-cancel · 거절 시뮬 → error metadata (514 ms)
  ✓ pos-void · QRIS 취소 (544 ms)
Tests: 4 passed, 4 total
```

단위 테스트 (종료 코드 0):
```
Tests: 11 passed, 11 total
```

precheck: PASS 5/5
