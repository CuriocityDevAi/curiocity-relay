조사 11곳 · 🔴 3 · 🟡 0 · 🟢 8

## 조사 대상 (원본 8항목 = 11 call sites + 추가 2)

| # | 파일:줄 (현재 main) | 메서드 | 존재 여부 | 근거 | 위험도 |
|---|---------------------|--------|-----------|------|--------|
| 1 | `api/hooks/payment/xendit/route.ts:295` | `updatePaymentSession?.` | ✅ EXISTS | `@medusajs/types` payment/service.d.ts:403 | 🟢 |
| 2 | `api/admin/pos/orders/[id]/qris-status/route.ts:164` | `getPaymentStatus?.` | ❌ MISSING | `IPaymentModuleService`에 없음; `IPaymentProvider`(provider.d.ts:671)에만 있음 | 🔴 |
| 3 | `api/admin/pos/orders/[id]/qris-regenerate/route.ts:120` | `updatePaymentSession?.` | ✅ EXISTS | 위와 동일 | 🟢 |
| 4 | `api/admin/pos/orders/[id]/tenders/route.ts:934` | `updatePaymentCollections?.` | ✅ EXISTS | payment/service.d.ts:224 | 🟢 |
| 5 | `api/admin/pos/orders/[id]/tenders/route.ts:1214` | `deletePaymentSessions?.` | ✅ EXISTS | MedusaService(`PaymentSession`) 자동생성: `delete`+`pluralize("PaymentSession")` | 🟢 |
| 6 | `api/admin/pos/orders/[id]/tenders/route.ts:1216` | `deletePaymentCollections?.` | ✅ EXISTS | payment/service.d.ts:294,307 + MedusaService 자동생성 | 🟢 |
| 7 | `workflows/pos-fulfill/steps/execute-fulfillment.ts:267` | `cancelFulfillment?.` | ✅ EXISTS | `@medusajs/fulfillment` fulfillment-module-service.d.ts:118 | 🟢 |
| 8 | `workflows/pos-fulfill/utils.ts:50` | `listReservationItems?.` | ✅ EXISTS | MedusaService(`ReservationItem`) 자동생성 + `@medusajs/types` inventory/service.d.ts:179 | 🟢 |
| 9 | `workflows/pos-fulfill/utils.ts:88` | `listReservationItems?.` | ✅ EXISTS | 위와 동일 | 🟢 |
| A | `api/admin/pos/orders/[id]/qris-cancel/route.ts:173` | `cancelPaymentSession?.` | ❌ MISSING | `IPaymentModuleService` 어디에도 없음; 단위 테스트는 mock으로 위장 통과 | 🔴 |
| B | `workflows/pos-void/steps.ts:126` | `cancelPaymentSession?.` | ❌ MISSING | 위와 동일; `(paymentModule as any)` cast가 미존재를 가림 | 🔴 |

---

## 🔴 위험 상세

### 2. `qris-status/route.ts:164` — `getPaymentStatus` 없음
- **현상**: `paymentModule.getPaymentStatus` = `undefined` → `?.()` 로 조용히 `undefined` 반환.
- `remote` 가 `undefined`이므로 `if (remote && typeof remote === "object")` 분기 미진입.
- **운영 영향**: 항상 `{ status: "pending" }` 응답. Xendit에서 결제가 성공(`captured`)해도 POS 화면은 계속 "pending" 표시 → 중복 결제 시도 또는 주문 미완 처리 위험.
- **v2 올바른 API 후보**: `IPaymentModuleService`에 직접 상태 조회 메서드 없음. `paymentModule.listPaymentSessions({ id })` 로 저장된 상태를 읽거나, payment provider 서비스를 직접 resolve해 `getPaymentStatus(input)` 호출 필요.

### A. `qris-cancel/route.ts:173` — `cancelPaymentSession` 없음
- **현상**: `paymentModule.cancelPaymentSession` = `undefined` → `?.()` 완전 no-op.
- Medusa DB에서 session 상태 미변경, Xendit cancel API 미호출.
- route는 `{ ok: true, canceled: [{session_id, xendit_status: "CANCELED"}] }` 성공 응답 반환 (실제는 아무것도 안 됨).
- **운영 영향**: QRIS 취소 UI 성공 표시 → 실제 Xendit 결제는 취소 안 됨 → 돈 이중 취소 또는 미취소 혼선. PR #523이 고친 원래 버그와 동일 패턴.
- **v2 올바른 API 후보**: `paymentModule.deletePaymentSession(sessionId)` (Medusa DB session 삭제) + Xendit REST `cancelPaymentRequest` 직접 호출. 또는 authorized 상태면 `paymentModule.cancelPayment(paymentId)`.

### B. `pos-void/steps.ts:126` — `cancelPaymentSession` 없음 (동일 패턴)
- **현상**: pos-void workflow에서 QRIS session 취소 step이 no-op.
- void 완료 후에도 Medusa/Xendit에서 QRIS session이 pending 상태로 잔존.
- **운영 영향**: void된 주문의 QRIS session이 살아있어 추후 결제 훅 수신 시 오작동, 재고/상태 불일치 위험.
- **v2 올바른 API 후보**: 위(A)와 동일.

---

## 🟢 무해 패턴 공통 분석

- `updatePaymentSession`, `updatePaymentCollections`, `cancelFulfillment`, `listReservationItems`는 Medusa v2.17 `@medusajs/types` 공식 인터페이스에 정의되어 있거나 `MedusaService` 자동생성 메서드로 런타임 존재 확인.
- `deletePaymentSessions` / `deletePaymentCollections`는 `.d.ts`에 없지만 `MedusaService({PaymentSession, PaymentCollection, ...})` 가 `delete`+`pluralize(모델명)` 패턴으로 자동생성 (medusa-service.js:42).
- 이 위치들의 `?.` 는 불필요하지만 무해: 타입 미노출로 인한 개발자 방어적 작성.

---

## 추가 조사 (REQ #3) — 원본 8곳 외 전수 조사 결과

전체 `apps/commerce-core/src/**/*.ts` grep 결과 모듈 서비스 메서드 `?.()` 패턴:
- 추가 발견: **A, B** (위 표) — `cancelPaymentSession?.` 2곳 (qris-cancel, pos-void).
- 그 외 없음 (logger / error 객체 접근은 대상 제외).

총계: 원본 9 call sites + 추가 2 = **11곳**, 🔴 3 (전부 `cancelPaymentSession` 또는 `getPaymentStatus`) · 🟢 8.
