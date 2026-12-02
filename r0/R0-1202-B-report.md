PR #526 REQUEST_CHANGES · 증거 ✓ · 회귀 0 ✓ · 거절 경보 구멍 있음 · order_id 오염 0 ✓ · 스펙 4/4 · QRIS 회귀 25/25

## 리뷰 대상
- storeport PR #526 · `fix/m2-1202-b-qris-cancel-metadata`
- https://github.com/CuriocityDevAi/storeport/pull/526
- 변경: `apps/commerce-core/src/api/admin/pos/orders/[id]/qris-cancel/route.ts` · `apps/commerce-core/src/workflows/pos-void/steps.ts` · `integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts` (+213 / -15)

## [REQ] 검증

### 1) PR 본문 실행 로그
✓ 통합 테스트 명령 (`NODE_OPTIONS=--experimental-vm-modules npx jest integration-tests/pos/m2-1201-g-...`) · 4 passed / 4 total · 종료 코드 0 · 단위 11/11 · precheck PASS=5 모두 본문에 명기.

### 2) 회귀 0
- **응답 계약**: route 200 응답 `{ ok, order_id, status: 'paid'|'expired', canceled[] }` 불변 (origin/main 과 동일).
- **paid-wins**: `route.ts:233~259` 4단계 재조회 → `paidAfter` 로 `status: "paid"` 뒤집기 로직 보존.
- **non-fatal 기록**: route 3-b 블록(`try { … updateOrders } catch { }`) · steps.ts metadata 블록(`try { … } catch { /* non-fatal */ }`) 둘 다 bare catch, 취소 자체 실패시키지 않음.
- **append 전용**: 두 경로 모두 `{ ...existingMeta, qris_cancellations: [...existingCancels, ...newEntries] }` — 기존 키 덮어쓰기 없음. `existingCancels` 는 `Array.isArray(...) ? ... : []` 로 안전 디폴트.

### 3) M2 메모·거절 경보 구멍 — **존재함 → 필수 수정**
`apps/commerce-core/src/modules/payment_xendit/services/xendit-qris-provider.ts:202~237` 직접 읽음.
```ts
async cancelPayment(input: CancelPaymentInput) {
  …
  try {
    const resp = await client.cancelPaymentRequest(paymentRequestId);
    return { ...(input.data ?? {}), xendit_status: resp.status, xendit_canceled_at: ... };
  } catch (_e) {
    // 이미 취소/만료 상태 등은 조용히 흡수 (void 는 멱등해야 함).
    return (input.data ?? {}) as CancelPaymentOutput;  // ← 모든 Xendit 오류 흡수
  }
}
async deletePayment(input) {
  return (await this.cancelPayment(input as CancelPaymentInput)) as DeletePaymentOutput;
}
```

**돈 사고 재현 경로**: Xendit `/payment_requests/.../cancel` → 4xx/5xx →
1. provider.cancelPayment catch 로 흡수 → `input.data` 그대로 (xendit_status 는 cancel 시점 값).
2. payment module `deletePaymentSession` 은 throw 없음.
3. route.ts 는 catch 로 떨어지지 않아 `canceled.push({ … xendit_status: "CANCELED" })` 하드코딩 성공 상태 push (`route.ts:186~189`).
4. metadata.qris_cancellations 에 `xendit_status: "CANCELED"` append (Xendit 쪽 QR 은 살아있음).
5. `QRIS_CANCEL_REJECTED` 경보 0건 → 운영·매장 모두 "취소됨" 오인 → R0-1201-K 돈 사고 경로 그대로.

테스트 case 3 (`jest.spyOn(paymentModule, "deletePaymentSession").mockRejectedValueOnce(...)`) 은 **payment module 레이어** throw 만 커버. Xendit 자체 거절은 테스트도 코드도 커버 안 함.

**필수 수정 요청**(REQ 3 지시 그대로):
- (A) provider catch 블록에서 non-404/400 오류는 `{ xendit_status: "error", xendit_error: msg }` 로 결과에 남겨 route/workflow 가 감지·`QRIS_CANCEL_REJECTED` 경보 + metadata `xendit_status: "error"` 기록하도록 바꿀 것, 또는
- (B) route/workflow 가 `deletePaymentSession` return 값에서 `xendit_status` 가 실제 Xendit 응답으로 바뀌었는지 확인해 차이 나면 실패로 간주. (A) 가 명확.
- 신규 통합 테스트 1건: Xendit cancel 엔드포인트 5xx mock → metadata `xendit_status: "error"` + `QRIS_CANCEL_REJECTED` 경보 1건.

### 4) pos-void order_id 자동 발견 — ✓ 안전
`steps.ts:166~181` 에서 `payment_collections[0].id → query.graph("order_payment_collection", filters: { payment_collection_id }).order.id` 로 발견.
- 상위 workflow (`pos-void/index.ts:62~68`) 가 `loadOrderForVoidStep({ order_id: input.order_id })` 로 특정 주문 pc 만 로드해 step 에 넘김 → **배열 안 pc 는 모두 같은 order 소속** → 첫 pc 로 발견해도 다른 주문 metadata 를 건드릴 수 없음.
- **nit (선택)**: workflow 가 `input.order_id` 를 쥐고 있는데 step 에 안 넘기고 매번 재조회하는 건 낭비. `cancelQrisSessionsStep({ payment_collections, order_id: input.order_id })` 로 하면 쿼리 1건 절약.

### 5) 통합 스펙 직접 실행·QRIS 회귀 (storeport 기본 port · hostname 유래 20000~24999 · 8093/8095 미사용)

| spec | 결과 | 비고 |
|---|---|---|
| `integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts` | **4/4 PASS** (13.255s · exit 0) | 타깃 PR 스펙 |
| `integration-tests/pos/m2-1201-h-qris-status-remote.spec.ts` | **2/2 PASS** (10.168s) | QRIS 회귀 |
| `integration-tests/pos/pos-qris-simulate.spec.ts` | **12/12 PASS** (17.27s) | QRIS 회귀 |
| `integration-tests/pos/refund-qris-tender.spec.ts` + `refund-retry-qris.spec.ts` | **11/11 PASS** (18.094s) | QRIS 회귀 |
| `src/workflows/pos-void/__tests__/pos-void-workflow.unit.spec.ts` | **11/11 PASS** (1.913s) | pos-void 단위 |

통합 합계 (스펙 단위): m2-1201-g 4 · m2-1201-h 2 · pos-qris-simulate 12 · refund-qris-tender+refund-retry-qris 11 = 29/29 PASS.
리포트 제목 숫자는 "스펙 n/n" = m2-1201-g 4/4 · "QRIS 회귀 n/n" = 2+12+11 = 25/25 PASS.

### 6) 결론 PR 코멘트
`https://github.com/CuriocityDevAi/storeport/pull/526#issuecomment-7340925153` — 같은 계정이라 COMMENT 에 "REQUEST_CHANGES" 명시 (REQ 6 지시). 수정·머지 금지 지시 그대로.

## 요약
REQ 1·2·4·5 ✓. REQ 3 ✗ — Xendit 거절 경보 구멍 존재가 코드로 확인됨. 통과 조건상 **REQUEST_CHANGES**.
