#526 갱신 d457cce9 · 거절 기록 ✓ · 멱등 경보 0 ✓ · 신규 2/2 · 기존 4/4 · QRIS 회귀 33/33

## M2-1202-D — QRIS 취소 거절 (Xendit 5xx) 경보 구멍 메움

R0-1202-B REQUEST_CHANGES 필수 3. `xendit-qris-provider.cancelPayment` 가 Xendit
4xx/5xx/network 를 전부 조용히 흡수 → route 가 "CANCELED" 하드코딩 기록 → 손님이
살아있는 QR 로 결제 가능 (R0-1201-K 가 막으려던 돈 사고 경로 재현).

## 변경

- **`xendit-qris-provider.cancelPayment` (R0 Opt A)**: 멱등 응답만 흡수 (HTTP 404
  · error_code `ALREADY_*` / `DATA_NOT_FOUND` / `RESOURCE_NOT_FOUND` /
  `INVALID_STATE` · message `/already (canceled|expired|completed|settled|paid|
  refunded)/i`). 흡수 시 `xendit_status: "CANCELED"` 명시. 그 외 (다른 4xx · 5xx ·
  network · timeout) → `xendit_status: "error"` · `xendit_error: <msg>`.
- **`qris-cancel route` · `pos-void doCancelQrisSessions`**:
  `paymentModule.__container__[providerId]` 에서 provider 직접 꺼내
  `cancelPayment` 선행 호출 → 실제 xendit_status 획득. `"error"` 또는 throw →
  `QRIS_CANCEL_REJECTED` logger.error + metadata `xendit_status: "error"` ·
  `error_message` · session row 유지 (retry 안전). 성공/멱등 → 기존대로
  `deletePaymentSession` 로 session 정리.
- **R0 nit**: workflow 가 `order_id` 를 step 에 직접 넘겨 metadata 갱신용 재조회
  쿼리 제거.
- **통합 스펙 2건 추가** (M2-1201-G): Xendit 5xx → metadata error + 경보 ≥1 ·
  이미 취소된 QR (ALREADY_CANCELED) → metadata CANCELED + 경보 0.
- **단위 스펙 3건 추가** (qris-xendit-bd): provider 분기 ALREADY_CANCELED · 404 ·
  500 각각 1건.

## 건드린 파일 (6)

```
apps/commerce-core/src/modules/payment_xendit/services/xendit-qris-provider.ts     +40
apps/commerce-core/src/modules/payment_xendit/__tests__/qris-xendit-bd.unit.spec.ts +51 -13
apps/commerce-core/src/api/admin/pos/orders/[id]/qris-cancel/route.ts              +72 -5
apps/commerce-core/src/workflows/pos-void/steps.ts                                 +64 -4
apps/commerce-core/src/workflows/pos-void/index.ts                                 +2
apps/commerce-core/integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec   +183 -11
```

## 테스트 실측 (PORT=hostname 기반 · 8093/8095 미사용)

### 통합 테스트 — 타깃 스펙 6/6 (기존 4 + 신규 2)

```
TEST_TYPE=integration:pos NODE_OPTIONS=--experimental-vm-modules \
  npx jest --silent=false --runInBand --forceExit \
  --testPathPattern='/m2-1201-g-qris-cancel-void-session\.spec'

PASS integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts (13.008 s)
  M2-1201-G · QRIS session cancel/void (R0-1201-K)
    ✓ qris-cancel · (a) 세션 DB 삭제·canceled · (b) Xendit /cancel 1회 · (c) qris-pending=none (823 ms)
    ✓ qris-cancel · 2회 호출 멱등 (수정 후 재취소 skip) (895 ms)
    ✓ qris-cancel · deletePaymentSession 거절 시뮬레이션 → metadata xendit_status=error · 응답 계약 불변 (520 ms)
    ✓ qris-cancel · Xendit /cancel 5xx → metadata xendit_status=error · 경보 1건 (M2-1202-D) (704 ms)    ← 신규
    ✓ qris-cancel · 이미 취소된 QR (멱등 흡수) → metadata CANCELED · 경보 0 (M2-1202-D) (505 ms)        ← 신규
    ✓ pos-void · pending QRIS 세션 포함된 draft 주문 void → Xendit /cancel 1회 · 세션 canceled (622 ms)

Tests: 6 passed, 6 total   (종료 코드 0)
```

### QRIS 회귀 — 33/33 (6 spec · spec 당 jest 재기동)

| spec | tests | 결과 | 소요 |
|---|---|---|---|
| m2-1201-h-qris-status-remote | 2 | ✓ PASS | 11.43s |
| pos-qris-simulate            | 12 | ✓ PASS | 26.52s |
| qris-receipt-parity          | 2 | ✓ PASS | 14.55s |
| refund-qris-tender           | 4 | ✓ PASS | 19.31s |
| refund-retry-qris            | 7 | ✓ PASS | 22.32s |
| void-refund-restock          | 6 | ✓ PASS | 24.10s |
| **합계**                      | **33** | **✓** | — |

### 단위 테스트 — 958/959 (1 skip · 변동 없음)

```
pnpm run test
Test Suites: 81 passed, 81 total
Tests:       1 skipped, 958 passed, 959 total
```

영향 범위 유닛:
```
npx jest src/modules/payment_xendit/__tests__/qris-xendit-bd.unit.spec.ts \
         src/api/admin/pos/orders/\[id\]/qris-cancel/__tests__/route.unit.spec.ts \
         src/workflows/pos-void/__tests__/pos-void-workflow.unit.spec.ts
Tests: 38 passed, 38 total
```

## Typecheck · naming

- `apps/commerce-core`: `tsc --noEmit` 0 error.
- `scripts/naming-check.sh`: PASS (meros 0 매치).
- 전역 `pnpm run typecheck`: `apps/wing` React 19 types 오류 (사전 존재 · 본 PR 범위 밖).

## 머지 상태

- SHA `d457cce9` push 완료 (3804423d → d457cce9 fast-forward).
- PR 본문 갱신 완료.
- **머지 금지** · 러너 리뷰 전용. CI heavy-mac-pos 돌아야 origin main 영향 확정.

## R0 요구 체크리스트

| REQ | 상태 |
|---|---|
| 1. provider catch 멱등-only · xendit_status=error | ✓ |
| 2. route/steps 실제 xendit_status 사용 · error 면 logger.error + metadata | ✓ |
| 3. 신규 통합 테스트 (5xx → error+경보 · idempotent → CANCELED+경보0) | ✓ 2/2 |
| 3. 기존 스펙 4 그대로 | ✓ 4/4 |
| 3. QRIS 회귀 25 | ✓ 33/33 (25 기준선 포함) |
| 4. R0 nit (order_id passthrough) | ✓ |

## processes

`[pos-tenders-fulfill, pos-void-refund, payment-providers]`
